"""
flashcard_service.py
────────────────────
Uses the NEW google-genai SDK (google.genai) — pip install google-genai
NOT the old google-generativeai SDK.

Pinecone + Gemini 2.0 Flash for flashcard generation.
"""

from __future__ import annotations

import json
import logging
import os
from typing import Any

from google import genai                          # ✅ new SDK
from google.genai import types as genai_types    # ✅ new SDK types
from pinecone import Pinecone

logger = logging.getLogger(__name__)

# ── lazy singletons ───────────────────────────────────────────────────────────

_pinecone_client: Pinecone | None  = None
_pinecone_index:  Any | None       = None
_genai_client:    genai.Client | None = None     # ✅ new SDK uses Client object


def _get_pinecone_index():
    global _pinecone_client, _pinecone_index
    if _pinecone_index is None:
        _pinecone_client = Pinecone(api_key=os.environ["PINECONE_API_KEY"])
        _pinecone_index  = _pinecone_client.Index(os.environ["PINECONE_INDEX_NAME"])
    return _pinecone_index


def _get_genai_client() -> genai.Client:
    global _genai_client
    if _genai_client is None:
        _genai_client = genai.Client(api_key=os.environ["GEMINI_API_KEY"])  # ✅ new SDK
    return _genai_client


# ── embedding ─────────────────────────────────────────────────────────────────

def _embed_query(text: str) -> list[float]:
    """Embed text using the new google-genai SDK."""
    client = _get_genai_client()
    result = client.models.embed_content(
        model="text-embedding-004",          # ✅ no "models/" prefix in new SDK
        contents=text,
        config=genai_types.EmbedContentConfig(
            task_type="RETRIEVAL_QUERY",     # ✅ uppercase in new SDK
        ),
    )
    return result.embeddings[0].values


# ── pinecone query ────────────────────────────────────────────────────────────

def _query_pinecone(
    query_text: str,
    top_k: int = 8,
    namespace: str | None = None,
) -> list[str]:
    try:
        index  = _get_pinecone_index()
        vector = _embed_query(query_text)

        kwargs: dict[str, Any] = {
            "vector":           vector,
            "top_k":            top_k,
            "include_metadata": True,
        }
        if namespace:
            kwargs["namespace"] = namespace

        result = index.query(**kwargs)
        chunks = [
            match["metadata"].get("text", "")
            for match in result.get("matches", [])
            if match.get("score", 0) > 0.55
        ]
        return [c for c in chunks if c.strip()]
    except Exception as exc:
        logger.warning("Pinecone query failed: %s", exc)
        return []


# ── prompt builder ────────────────────────────────────────────────────────────

def _build_prompt(topic: str, card_count: int, context_chunks: list[str]) -> str:
    context_section = ""
    if context_chunks:
        joined = "\n\n---\n\n".join(context_chunks[:6])
        context_section = f"""
Use the following source material as your primary knowledge base:

<source_material>
{joined}
</source_material>

"""
    return f"""You are an expert educational content creator.
{context_section}
Generate exactly {card_count} high-quality study flashcards about: **{topic}**

Rules:
- Questions must be clear, specific, and test deep understanding (not trivial)
- Answers must be concise but complete (2-4 sentences max)
- Cover different aspects: definitions, mechanisms, examples, comparisons
- If source material is provided, derive questions directly from it
- Do NOT number the cards
- Return ONLY a valid JSON array, nothing else, no markdown fences

Format:
[
  {{"question": "...", "answer": "..."}},
  ...
]"""


# ── gemini call ───────────────────────────────────────────────────────────────

def _call_gemini(prompt: str) -> list[dict]:
    client   = _get_genai_client()
    response = client.models.generate_content(      # ✅ new SDK: client.models.generate_content
        model="gemini-flash-lite-latest",                   # ✅ updated model name
        contents=prompt,                            # ✅ new SDK: 'contents' not 'content'
    )
    text = response.text.strip()

    # Strip markdown fences if present
    if text.startswith("```"):
        text = text.split("```")[1]
        if text.startswith("json"):
            text = text[4:]
    text = text.strip().rstrip("```").strip()

    cards = json.loads(text)
    if not isinstance(cards, list):
        raise ValueError("Gemini returned non-list JSON")
    return cards


# ── public API ────────────────────────────────────────────────────────────────

class FlashcardService:

    class ServiceError(Exception):
        pass

    @staticmethod
    def generate_from_topic(topic: str, card_count: int = 10) -> list[dict]:
        """
        Generate flashcards for a topic.
        Auto-enriches with Pinecone context when relevant chunks exist.
        Falls back to pure Gemini knowledge if no chunks found.
        """
        chunks = _query_pinecone(topic, top_k=8)
        prompt = _build_prompt(topic, card_count, chunks)

        try:
            cards = _call_gemini(prompt)
        except Exception as exc:
            raise FlashcardService.ServiceError(
                f"Gemini generation failed: {exc}"
            ) from exc

        clean: list[dict] = []
        for card in cards:
            if isinstance(card, dict) and card.get("question") and card.get("answer"):
                clean.append({
                    "question": str(card["question"]).strip(),
                    "answer":   str(card["answer"]).strip(),
                })
        return clean[:card_count]

    @staticmethod
    def generate_from_pdf(
        pdf_material,       # Material instance
        topic: str,
        card_count: int = 10,
    ) -> list[dict]:
        """
        Generate flashcards scoped to a specific indexed PDF namespace in Pinecone.
        Falls back to topic-only generation if no relevant chunks found.
        """
        namespace = pdf_material.pinecone_id or None
        chunks    = _query_pinecone(topic, top_k=10, namespace=namespace)

        if not chunks:
            logger.warning(
                "No relevant chunks for topic '%s' in PDF '%s'. Falling back to topic.",
                topic, pdf_material.title,
            )

        prompt = _build_prompt(
            topic          = f"{topic} (from: {pdf_material.title})",
            card_count     = card_count,
            context_chunks = chunks,
        )

        try:
            cards = _call_gemini(prompt)
        except Exception as exc:
            raise FlashcardService.ServiceError(
                f"Gemini generation failed: {exc}"
            ) from exc

        clean: list[dict] = []
        for card in cards:
            if isinstance(card, dict) and card.get("question") and card.get("answer"):
                clean.append({
                    "question": str(card["question"]).strip(),
                    "answer":   str(card["answer"]).strip(),
                })
        return clean[:card_count]

    @staticmethod
    def generate_from_text(
        text: str,
        topic: str,
        card_count: int = 10,
    ) -> list[dict]:
        """
        Generate flashcards from raw extracted text (e.g. directly uploaded PDF).
        Used by GenerateFromPDFView when student uploads a file.
        """
        prompt = _build_prompt(topic, card_count, [text])
        try:
            cards = _call_gemini(prompt)
        except Exception as exc:
            raise FlashcardService.ServiceError(
                f"Gemini generation failed: {exc}"
            ) from exc

        clean: list[dict] = []
        for card in cards:
            if isinstance(card, dict) and card.get("question") and card.get("answer"):
                clean.append({
                    "question": str(card["question"]).strip(),
                    "answer":   str(card["answer"]).strip(),
                })
        return clean[:card_count]