"""
apps/flashcards/views.py
─────────────────────────
All 8 endpoints in one file — no views_extra.py needed.

POST /api/flashcards/generate/topic/           → GenerateFromTopicView
POST /api/flashcards/generate/pdf/             → GenerateFromPDFView
GET  /api/flashcards/decks/                    → DeckListView
GET/PATCH/DELETE /api/flashcards/decks/<pk>/   → DeckDetailView
POST /api/flashcards/decks/<pk>/regenerate/    → RegenerateDeckView
PATCH/DELETE /api/flashcards/cards/<pk>/       → CardDetailView
"""

from __future__ import annotations
import io
import logging

from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.materials.models import Material

# ✅ CORRECT: flashcard_service.py lives in the same folder (apps/flashcards/)
from .flashcard_service import FlashcardService
from .models import Flashcard, FlashcardDeck
from .serializers import (
    FlashcardDeckDetailSerializer,
    FlashcardDeckListSerializer,
    FlashcardSerializer,
    GenerateFromTopicSerializer,
)

logger = logging.getLogger(__name__)


# ─── Shared helper ────────────────────────────────────────────────────────────

def _create_deck_with_cards(
    student,
    title: str,
    topic: str,
    source: str,
    card_count: int,
    cards_data: list[dict],
    pdf_material=None,
) -> FlashcardDeck:
    deck = FlashcardDeck.objects.create(
        student      = student,
        title        = title,
        topic        = topic,
        source       = source,
        pdf_material = pdf_material,
        card_count   = len(cards_data),
        created_by   = student.username,
    )
    Flashcard.objects.bulk_create([
        Flashcard(
            deck       = deck,
            question   = c["question"],
            answer     = c["answer"],
            order      = i,
            created_by = student.username,
        )
        for i, c in enumerate(cards_data)
    ])
    return deck


# ─── Generate from Topic ──────────────────────────────────────────────────────

class GenerateFromTopicView(APIView):
    """
    POST /api/flashcards/generate/topic/
    Body: { "topic": "...", "num_cards": 10, "title": "...", "extra_instructions": "..." }
    """
    permission_classes = [IsAuthenticated]

    def post(self, request: Request) -> Response:
        ser = GenerateFromTopicSerializer(data=request.data)
        ser.is_valid(raise_exception=True)

        topic      = ser.validated_data["topic"]
        num_cards  = ser.validated_data["num_cards"]
        title      = ser.validated_data.get("title") or topic

        try:
            cards_data = FlashcardService.generate_from_topic(
                topic=topic, card_count=num_cards
            )
        except FlashcardService.ServiceError as exc:
            logger.exception("generate_from_topic failed: %s", exc)
            return Response(
                {"error": "generation_failed", "detail": str(exc)},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        if not cards_data:
            return Response(
                {"error": "no_cards", "detail": "AI returned no cards. Try a different topic."},
                status=status.HTTP_422_UNPROCESSABLE_ENTITY,
            )

        deck = _create_deck_with_cards(
            student    = request.user,
            title      = title,
            topic      = topic,
            source     = "hybrid",
            card_count = num_cards,
            cards_data = cards_data,
        )
        return Response(
            FlashcardDeckDetailSerializer(deck).data,
            status=status.HTTP_201_CREATED,
        )


# ─── Generate from PDF ────────────────────────────────────────────────────────

class GenerateFromPDFView(APIView):
    """
    POST /api/flashcards/generate/pdf/

    Accepts EITHER:
      • multipart/form-data  →  upload_pdf (File),  num_cards, [title], [extra_instructions]
      • application/json     →  material_id (int),  num_cards, [title], [extra_instructions]
    """
    permission_classes = [IsAuthenticated]

    def post(self, request: Request) -> Response:
        import logging
        logger = logging.getLogger(__name__)
        logger.warning("PDF generate request.data: %s", dict(request.data))
        logger.warning("PDF generate request.FILES: %s", dict(request.FILES))

        num_cards   = int(request.data.get("num_cards", 10))
        title       = request.data.get("title", "") or ""
        upload_pdf  = request.FILES.get("upload_pdf")
        # Accept pdf_id (frontend) or material_id (legacy)
        material_id = (
            request.data.get("pdf_id")
            or request.data.get("material_id")
        )

        # ── Path A: uploaded PDF file ─────────────────────────────────────
        if upload_pdf:
            try:
                import pdfplumber
                text_chunks: list[str] = []
                with pdfplumber.open(io.BytesIO(upload_pdf.read())) as pdf:
                    for page in pdf.pages:
                        t = page.extract_text() or ""
                        if t.strip():
                            text_chunks.append(t)

                if not text_chunks:
                    return Response(
                        {"error": "empty_pdf", "detail": "PDF has no extractable text."},
                        status=status.HTTP_400_BAD_REQUEST,
                    )

                combined   = "\n\n".join(text_chunks[:20])
                topic      = title or upload_pdf.name.replace(".pdf", "")
                cards_data = FlashcardService.generate_from_text(
                    text=combined, topic=topic, card_count=num_cards
                )

            except FlashcardService.ServiceError as exc:
                return Response({"error": "generation_failed", "detail": str(exc)},
                                status=status.HTTP_502_BAD_GATEWAY)

            deck = _create_deck_with_cards(
                student    = request.user,
                title      = title or topic,
                topic      = topic,
                source     = "pdf",
                card_count = num_cards,
                cards_data = cards_data,
            )
            return Response(
                FlashcardDeckDetailSerializer(deck).data,
                status=status.HTTP_201_CREATED,
            )

        # ── Path B: existing material_id ──────────────────────────────────
        if material_id is not None and str(material_id) not in ("", "0", "None"):
            pdf = get_object_or_404(Material, pk=int(material_id))
            if pdf.uploaded_by != request.user and request.user.role != "admin":
                return Response({"error": "forbidden"}, status=status.HTTP_403_FORBIDDEN)
            if not pdf.is_indexed:
                return Response(
                    {"error": "not_indexed", "detail": "PDF is not yet indexed in the vector DB."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            topic = title or pdf.title
            try:
                cards_data = FlashcardService.generate_from_pdf(
                    pdf_material=pdf, topic=topic, card_count=num_cards
                )
            except FlashcardService.ServiceError as exc:
                return Response({"error": "generation_failed", "detail": str(exc)},
                                status=status.HTTP_502_BAD_GATEWAY)

            deck = _create_deck_with_cards(
                student      = request.user,
                title        = title or pdf.title,
                topic        = topic,
                source       = "pdf",
                card_count   = num_cards,
                cards_data   = cards_data,
                pdf_material = pdf,
            )
            return Response(
                FlashcardDeckDetailSerializer(deck).data,
                status=status.HTTP_201_CREATED,
            )

        return Response(
            {"error": "bad_request", "detail": "Provide upload_pdf (file) or material_id (int)."},
            status=status.HTTP_400_BAD_REQUEST,
        )


# ─── Deck List ────────────────────────────────────────────────────────────────

class DeckListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request: Request) -> Response:
        decks = FlashcardDeck.objects.filter(student=request.user)
        return Response(FlashcardDeckListSerializer(decks, many=True).data)


# ─── Deck Detail ──────────────────────────────────────────────────────────────

class DeckDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def _get_deck(self, pk, user):
        return get_object_or_404(FlashcardDeck, pk=pk, student=user)

    def get(self, request: Request, pk: int) -> Response:
        deck = self._get_deck(pk, request.user)
        return Response(FlashcardDeckDetailSerializer(deck).data)

    def patch(self, request: Request, pk: int) -> Response:
        deck = self._get_deck(pk, request.user)
        ser  = FlashcardDeckDetailSerializer(deck, data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        deck.updated_by = request.user.username
        ser.save()
        return Response(ser.data)

    def delete(self, request: Request, pk: int) -> Response:
        deck = self._get_deck(pk, request.user)
        deck.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ─── Regenerate Deck ──────────────────────────────────────────────────────────

class RegenerateDeckView(APIView):
    """
    POST /api/flashcards/decks/<pk>/regenerate/
    Body: { "num_cards": 15, "extra_instructions": "focus on examples" }

    Deletes all existing cards and generates fresh ones.
    Topic and source are preserved from the original deck.
    """
    permission_classes = [IsAuthenticated]

    def post(self, request: Request, pk: int) -> Response:
        deck = get_object_or_404(FlashcardDeck, pk=pk, student=request.user)

        num_cards = int(request.data.get("num_cards", deck.card_count))

        try:
            if deck.source == "pdf" and deck.pdf_material and deck.pdf_material.is_indexed:
                cards_data = FlashcardService.generate_from_pdf(
                    pdf_material = deck.pdf_material,
                    topic        = deck.topic,
                    card_count   = num_cards,
                )
            else:
                cards_data = FlashcardService.generate_from_topic(
                    topic      = deck.topic,
                    card_count = num_cards,
                )
        except FlashcardService.ServiceError as exc:
            return Response({"error": "generation_failed", "detail": str(exc)},
                            status=status.HTTP_502_BAD_GATEWAY)

        # Replace all cards atomically
        deck.cards.all().delete()
        Flashcard.objects.bulk_create([
            Flashcard(
                deck       = deck,
                question   = c["question"],
                answer     = c["answer"],
                order      = i,
                created_by = request.user.username,
            )
            for i, c in enumerate(cards_data)
        ])
        deck.card_count = len(cards_data)
        deck.updated_by = request.user.username
        deck.save(update_fields=["card_count", "updated_by", "updated_at"])

        return Response(FlashcardDeckDetailSerializer(deck).data)


# ─── Card Detail ──────────────────────────────────────────────────────────────

class CardDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def _get_card(self, pk, user):
        card = get_object_or_404(Flashcard, pk=pk)
        if card.deck.student != user:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("You do not own this card.")
        return card

    def patch(self, request: Request, pk: int) -> Response:
        card = self._get_card(pk, request.user)
        ser  = FlashcardSerializer(card, data=request.data, partial=True)
        ser.is_valid(raise_exception=True)
        card.updated_by = request.user.username
        ser.save()
        return Response(ser.data)

    def delete(self, request: Request, pk: int) -> Response:
        card = self._get_card(pk, request.user)
        card.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)