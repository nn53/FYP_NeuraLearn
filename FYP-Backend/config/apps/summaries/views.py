from __future__ import annotations

import logging
from typing import Any

from django.db import models as django_models
from django.shortcuts import get_object_or_404
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from apps.materials.models import Material
from .models import AISummary
from .serializers import (
    SummaryListSerializer,
    SummaryDetailSerializer,
    GenerateFromMaterialSerializer,
    GenerateFromTopicSerializer,
    RenameSummarySerializer,
    QueryVectorsSerializer,
)
from .services import SummaryService

logger = logging.getLogger(__name__)


def _accessible_materials(user):
    """Materials the user is allowed to summarise."""
    if hasattr(user, "role") and user.role == "admin":
        return Material.objects.all()
    return Material.objects.filter(
        django_models.Q(uploaded_by=user) | django_models.Q(is_approved=True)
    )


# ── GET /api/summaries/  ──────────────────────────────────────────────────────

class SummaryListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request: Request) -> Response:
        qs = AISummary.objects.filter(generated_by=request.user)
        serializer = SummaryListSerializer(qs, many=True)
        return Response(serializer.data)


# ── GET/DELETE /api/summaries/<id>/  ──────────────────────────────────────────

class SummaryDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def _obj(self, pk: int, user: Any) -> AISummary:
        return get_object_or_404(AISummary, pk=pk, generated_by=user)

    def get(self, request: Request, pk: int) -> Response:
        return Response(SummaryDetailSerializer(self._obj(pk, request.user)).data)

    def delete(self, request: Request, pk: int) -> Response:
        self._obj(pk, request.user).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


# ── PATCH /api/summaries/<id>/rename/  ───────────────────────────────────────

class RenameSummaryView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request: Request, pk: int) -> Response:
        obj = get_object_or_404(AISummary, pk=pk, generated_by=request.user)
        serializer = RenameSummarySerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        obj.title = serializer.validated_data["title"]
        obj.updated_by = request.user.username
        obj.save(update_fields=["title", "updated_by", "updated_at"])
        return Response(SummaryDetailSerializer(obj).data)


# ── POST /api/summaries/generate/file/  ──────────────────────────────────────

class GenerateFromFileView(APIView):
    """
    Generate a summary from an existing Material (PDF already in DB + Pinecone).

    Body:
      {
        "material_id": 5,
        "title": "optional custom title",
        "extra_instructions": "focus on chapter 3"
      }
    """
    permission_classes = [IsAuthenticated]

    def post(self, request: Request) -> Response:
        serializer = GenerateFromMaterialSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        material_id       = serializer.validated_data.get("material_id")
        title             = serializer.validated_data.get("title", "")
        extra_instructions = serializer.validated_data.get("extra_instructions", "")

        # ── Resolve material ─────────────────────────────────────────────
        material = None
        if material_id:
            material = get_object_or_404(_accessible_materials(request.user), pk=material_id)

            if not material.is_indexed:
                return Response(
                    {
                        "error": "pdf_not_indexed",
                        "detail": "This PDF is still being indexed. Please try again shortly.",
                    },
                    status=status.HTTP_422_UNPROCESSABLE_ENTITY,
                )

        # ── Create placeholder ───────────────────────────────────────────
        summary = AISummary.objects.create(
            generated_by       = request.user,
            source_type        = "pdf",
            source_material    = material,
            title              = title or (material.title if material else ""),
            topic              = material.title if material else "",
            extra_instructions = extra_instructions,
            generation_status  = "pending",
            created_by         = request.user.username,
        )

        # ── Generate ─────────────────────────────────────────────────────
        try:
            content, key_points, chunk_count = SummaryService.generate_from_material(
                material=material,
                extra_instructions=extra_instructions,
            )
            summary.content           = content
            summary.key_points        = key_points
            summary.vector_chunk_count = chunk_count
            summary.generation_status = "done"
            summary.updated_by        = request.user.username
            summary.save()

        except SummaryService.QuotaExceededError:
            summary.generation_status = "failed"
            summary.save(update_fields=["generation_status"])
            return Response(
                {"error": "quota_exceeded", "detail": "AI quota exceeded. Try again later."},
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )
        except SummaryService.ServiceError as exc:
            logger.exception("SummaryService.generate_from_material failed: %s", exc)
            summary.generation_status = "failed"
            summary.save(update_fields=["generation_status"])
            return Response(
                {"error": "generation_failed", "detail": str(exc)},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        return Response(SummaryDetailSerializer(summary).data, status=status.HTTP_201_CREATED)


# ── POST /api/summaries/generate/topic/  ─────────────────────────────────────

class GenerateFromTopicView(APIView):
    """
    Generate a summary purely from a topic string (no PDF needed).

    Body:
      {
        "topic": "Photosynthesis",
        "title": "optional",
        "extra_instructions": "explain simply"
      }
    """
    permission_classes = [IsAuthenticated]

    def post(self, request: Request) -> Response:
        serializer = GenerateFromTopicSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        topic              = serializer.validated_data["topic"]
        title              = serializer.validated_data.get("title", "") or topic
        extra_instructions = serializer.validated_data.get("extra_instructions", "")

        summary = AISummary.objects.create(
            generated_by       = request.user,
            source_type        = "topic",
            topic              = topic,
            title              = title,
            extra_instructions = extra_instructions,
            generation_status  = "pending",
            created_by         = request.user.username,
        )

        try:
            content, key_points = SummaryService.generate_from_topic(
                topic=topic,
                extra_instructions=extra_instructions,
            )
            summary.content           = content
            summary.key_points        = key_points
            summary.generation_status = "done"
            summary.updated_by        = request.user.username
            summary.save()

        except SummaryService.QuotaExceededError:
            summary.generation_status = "failed"
            summary.save(update_fields=["generation_status"])
            return Response(
                {"error": "quota_exceeded", "detail": "AI quota exceeded. Try again later."},
                status=status.HTTP_429_TOO_MANY_REQUESTS,
            )
        except SummaryService.ServiceError as exc:
            logger.exception("SummaryService.generate_from_topic failed: %s", exc)
            summary.generation_status = "failed"
            summary.save(update_fields=["generation_status"])
            return Response(
                {"error": "generation_failed", "detail": str(exc)},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        return Response(SummaryDetailSerializer(summary).data, status=status.HTTP_201_CREATED)


# ── POST /api/summaries/<id>/regenerate/  ────────────────────────────────────

class RegenerateSummaryView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request: Request, pk: int) -> Response:
        summary = get_object_or_404(AISummary, pk=pk, generated_by=request.user)
        extra   = request.data.get("extra_instructions", summary.extra_instructions)

        summary.generation_status = "pending"
        summary.save(update_fields=["generation_status"])

        try:
            if summary.source_type == "topic":
                content, key_points = SummaryService.generate_from_topic(
                    topic=summary.topic,
                    extra_instructions=extra,
                )
                summary.content    = content
                summary.key_points = key_points
            else:
                content, key_points, chunk_count = SummaryService.generate_from_material(
                    material=summary.source_material,
                    extra_instructions=extra,
                )
                summary.content            = content
                summary.key_points         = key_points
                summary.vector_chunk_count = chunk_count

            summary.extra_instructions = extra
            summary.generation_status  = "done"
            summary.updated_by         = request.user.username
            summary.save()

        except Exception as exc:
            summary.generation_status = "failed"
            summary.save(update_fields=["generation_status"])
            return Response({"error": str(exc)}, status=status.HTTP_502_BAD_GATEWAY)

        return Response(SummaryDetailSerializer(summary).data)


# ── POST /api/summaries/query/  ──────────────────────────────────────────────

class QueryVectorsView(APIView):
    """Ask a question about a summary's source material via vector search."""
    permission_classes = [IsAuthenticated]

    def post(self, request: Request) -> Response:
        serializer = QueryVectorsSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        question   = serializer.validated_data["question"]
        summary_id = serializer.validated_data.get("summary_id")

        material = None
        if summary_id:
            summary  = get_object_or_404(AISummary, pk=summary_id, generated_by=request.user)
            material = summary.source_material

        try:
            answer, chunks_used = SummaryService.query_vectors(
                question=question,
                material=material,
            )
        except SummaryService.ServiceError as exc:
            return Response({"error": str(exc)}, status=status.HTTP_502_BAD_GATEWAY)

        return Response({"answer": answer, "chunks_used": chunks_used})