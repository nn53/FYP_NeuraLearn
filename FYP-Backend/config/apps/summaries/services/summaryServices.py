"""
SummaryService — uses google-genai (new SDK) + Pinecone
"""
from __future__ import annotations
import logging
import os
from typing import TYPE_CHECKING

from google import genai
from google.genai import types
from pinecone import Pinecone

if TYPE_CHECKING:
    from apps.materials.models import Material

logger = logging.getLogger(__name__)

SYSTEM_PROMPT = (
    "You are an expert academic assistant. "
    "Generate high-quality summaries based ONLY on the provided content. "
    "Be factual, structured, and concise. Never hallucinate."
)


class SummaryService:

    class ServiceError(Exception):
        pass

    class QuotaExceededError(ServiceError):
        pass

    # ── Gemini client (new SDK) ────────────────────────────────────────────

    @staticmethod
    def _client() -> genai.Client:
        return genai.Client(api_key=os.environ["GEMINI_API_KEY"])

    # ── Pinecone ───────────────────────────────────────────────────────────

    @staticmethod
    def _pinecone_index():
        pc = Pinecone(api_key=os.environ["PINECONE_API_KEY"])
        return pc.Index(os.environ.get("PINECONE_INDEX_NAME", "study-materials"))

    @classmethod
    def _fetch_chunks(cls, material: "Material", top_k: int = 40) -> list[str]:
        """
        Fetch chunks from Pinecone using the material's namespace (pinecone_id).
        Chunks are stored per-PDF in namespaces like 'pdf_39'.
        """
        index = cls._pinecone_index()

        # Dimension is 1024 (confirmed from describe_index_stats)
        zero_vector = [0.0] * 1024

        results = index.query(
            vector=zero_vector,
            top_k=top_k,
            namespace=material.pinecone_id,   # e.g. "pdf_39"
            include_metadata=True,
        )
        matches = sorted(
            results.get("matches", []),
            key=lambda m: m.get("metadata", {}).get("chunk_index", 0),
        )
        chunks = [
            m["metadata"]["text"]
            for m in matches
            if m.get("metadata", {}).get("text")
        ]
        if not chunks:
            raise SummaryService.ServiceError(
                f"No chunks found in Pinecone namespace '{material.pinecone_id}' "
                f"for PDF '{material.title}'. Re-index this PDF and try again."
            )
        return chunks

    # ── Gemini generate ────────────────────────────────────────────────────

    @classmethod
    def _call_gemini(cls, prompt: str) -> str:
        client = cls._client()
        try:
            response = client.models.generate_content(
                model="gemini-flash-lite-latest",
                contents=prompt,
                config=types.GenerateContentConfig(
                    system_instruction=SYSTEM_PROMPT,
                    temperature=0.3,
                    max_output_tokens=2048,
                ),
            )
            return response.text.strip()
        except Exception as exc:
            msg = str(exc).lower()
            if "quota" in msg or "429" in msg:
                raise SummaryService.QuotaExceededError(str(exc)) from exc
            raise SummaryService.ServiceError(f"Gemini error: {exc}") from exc

    @staticmethod
    def _extract_key_points(content: str) -> list[str]:
        points = []
        for line in content.split("\n"):
            line = line.strip()
            if line.startswith(("- ", "• ", "* ")):
                points.append(line[2:].strip())
        return points[:10]

    # ── Public API ─────────────────────────────────────────────────────────

    @classmethod
    def generate_from_material(
        cls,
        material: "Material",
        extra_instructions: str = "",
    ) -> tuple[str, list[str], int]:
        """Returns (content, key_points, chunk_count)"""
        chunks = cls._fetch_chunks(material)
        combined = "\n\n---\n\n".join(chunks)
        extra = f"\n\nAdditional instructions: {extra_instructions}" if extra_instructions else ""

        prompt = (
            f"Generate a comprehensive summary of the following PDF content.\n"
            f"Include:\n"
            f"1. A brief overview paragraph\n"
            f"2. Key points as bullet points (- item)\n"
            f"3. Main concepts explained\n\n"
            f"PDF Title: {material.title}\n\n"
            f"Content:\n{combined}"
            f"{extra}"
        )

        content = cls._call_gemini(prompt)
        return content, cls._extract_key_points(content), len(chunks)

    @classmethod
    def generate_from_topic(
        cls,
        topic: str,
        extra_instructions: str = "",
    ) -> tuple[str, list[str]]:
        """Returns (content, key_points)"""
        extra = f"\n\nAdditional instructions: {extra_instructions}" if extra_instructions else ""

        prompt = (
            f"Generate a comprehensive academic summary about: {topic}\n\n"
            f"Include:\n"
            f"1. Overview paragraph\n"
            f"2. Key points as bullet points (- item)\n"
            f"3. Important concepts and definitions\n"
            f"4. Real-world applications if relevant"
            f"{extra}"
        )

        content = cls._call_gemini(prompt)
        return content, cls._extract_key_points(content)

    @classmethod
    def query_vectors(
        cls,
        question: str,
        material: "Material | None" = None,
    ) -> tuple[str, int]:
        """Returns (answer, chunks_used)"""
        if material and material.is_indexed:
            chunks = cls._fetch_chunks(material, top_k=10)
            context = "\n\n".join(chunks)
            prompt = (
                f"Answer this question based on the provided PDF content.\n\n"
                f"Question: {question}\n\n"
                f"PDF Content:\n{context}"
            )
            chunks_used = len(chunks)
        else:
            prompt = f"Answer this academic question: {question}"
            chunks_used = 0

        return cls._call_gemini(prompt), chunks_used