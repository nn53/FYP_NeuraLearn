"""
services.py — PDF pipeline helpers
════════════════════════════════════════════════════════════════════════════════
  1. upload_to_cloudinary(file_bytes) → (secure_url, public_id)
  2. index_pdf(pdf_obj, file_bytes)   → chunk → embed → upsert Pinecone
  3. query_pdf(pdf_obj, question)     → Pinecone retrieval + Gemini answer

Embedding model : llama-text-embed-v2  (Pinecone hosted inference, dim=1024)
LLM for answers : gemini-flash-lite-latest     (google-genai SDK  ← NEW official SDK)

Install:
    pip install google-genai cloudinary "pinecone[grpc]" pymupdf
"""
from __future__ import annotations

import time
import logging
from typing import TYPE_CHECKING

import cloudinary
import cloudinary.uploader
from google import genai                        # ← new SDK:  pip install google-genai
from google.genai import types as genai_types   # GenerateContentConfig lives here
from pinecone import Pinecone

# PyMuPDF for PDF text extraction
try:
    import fitz          # pip install pymupdf
    HAS_FITZ = True
except ImportError:
    HAS_FITZ = False

from django.conf import settings

if TYPE_CHECKING:
    from .models import PDFStudyMaterial

logger = logging.getLogger(__name__)

# ── Cloudinary ────────────────────────────────────────────────────────────────
cloudinary.config(
    cloud_name=settings.CLOUDINARY_CLOUD_NAME,
    api_key=settings.CLOUDINARY_API_KEY,
    api_secret=settings.CLOUDINARY_API_SECRET,
    secure=True,
)

# ── Pinecone (client + hosted inference) ──────────────────────────────────────
# Index name : materialupload
# Region     : aws us-east-1
# Model      : llama-text-embed-v2  (dim=1024)
#
# Passing `host` directly skips DNS lookup and connects faster.
# Host value: Pinecone Console → your index → "Host" field
_pc    = Pinecone(api_key=settings.PINECONE_API_KEY)
_index = _pc.Index(
    settings.PINECONE_INDEX_NAME,      # "materialupload"
    host=settings.PINECONE_INDEX_HOST, # full host URL from .env
)

EMBED_MODEL = "llama-text-embed-v2"   # hosted by Pinecone, dim=1024

# ── Gemini — new google-genai SDK ─────────────────────────────────────────────
# The old `google.generativeai` package is deprecated and removed.
# The new SDK uses google.genai.Client instead of genai.configure().
_gemini_client = genai.Client(api_key=settings.GEMINI_API_KEY)

GEMINI_MODEL = "gemini-flash-lite-latest"   # free tier: 1500 req/day, 15 req/min

_SYSTEM_INSTRUCTION = (
    "You are a helpful study assistant for university students. "
    "Answer questions using ONLY the context excerpts provided. "
    "If the answer is not in the context, say so clearly. "
    "Be concise, accurate, and educational."
)

_GEMINI_CONFIG = genai_types.GenerateContentConfig(
    temperature=0.2,
    max_output_tokens=800,
    system_instruction=_SYSTEM_INSTRUCTION,
)


# ─────────────────────────────────────────────────────────────────────────────
# 1.  Upload to Cloudinary
# ─────────────────────────────────────────────────────────────────────────────

def upload_to_cloudinary(
    file_bytes: bytes,
    original_filename: str = "upload.pdf",
) -> tuple[str, str]:
    """
    Upload raw PDF bytes to Cloudinary → 'study_pdfs/' folder.
    Stores the file with the user's original filename so downloads
    use the correct name (e.g. calculus_notes.pdf, not a UUID).
    Returns (secure_url, public_id).
    """
    # Strip path separators for safety, keep the original name
    safe_name = original_filename.replace("/", "_").replace("\\", "_")
    # Remove extension — Cloudinary adds it back automatically for raw files
    name_without_ext = safe_name.rsplit(".", 1)[0] if "." in safe_name else safe_name

    result = cloudinary.uploader.upload(
        file_bytes,
        folder="study_pdfs",
        resource_type="raw",       # PDFs must be raw type in Cloudinary
        public_id=name_without_ext,  # use original filename as the ID
        unique_filename=True,        # appends a short suffix if name taken
        overwrite=False,
    )
    return result["secure_url"], result["public_id"]


# ─────────────────────────────────────────────────────────────────────────────
# 2.  Embedding helpers  (Pinecone llama-text-embed-v2)
# ─────────────────────────────────────────────────────────────────────────────

def _embed_passages(texts: list[str]) -> list[list[float]]:
    """
    Embed a list of text chunks for indexing.
    input_type="passage" prepends the passage-tuned prompt prefix.
    Returns list of 1024-dim float vectors.
    """
    result = _pc.inference.embed(
        model=EMBED_MODEL,
        inputs=texts,
        parameters={"input_type": "passage", "truncate": "END"},
    )
    return [item["values"] for item in result]


def _embed_query(text: str) -> list[float]:
    """
    Embed a single search question for retrieval.
    input_type="query" uses the query-tuned prompt prefix — important for
    asymmetric models like llama-text-embed-v2 to improve recall.
    Returns a single 1024-dim float vector.
    """
    result = _pc.inference.embed(
        model=EMBED_MODEL,
        inputs=[text],
        parameters={"input_type": "query", "truncate": "END"},
    )
    return result[0]["values"]


# ─────────────────────────────────────────────────────────────────────────────
# 3.  Text chunking
# ─────────────────────────────────────────────────────────────────────────────

CHUNK_SIZE    = 500   # characters per chunk
CHUNK_OVERLAP = 50    # overlap between consecutive chunks

def _chunk_text(text: str) -> list[str]:
    """Split a long string into overlapping chunks."""
    chunks: list[str] = []
    start = 0
    while start < len(text):
        end = start + CHUNK_SIZE
        chunks.append(text[start:end])
        start = end - CHUNK_OVERLAP
    return chunks


# ─────────────────────────────────────────────────────────────────────────────
# 4.  Index PDF into Pinecone
# ─────────────────────────────────────────────────────────────────────────────

BATCH_SIZE = 96   # Pinecone inference safe batch limit

def index_pdf(pdf_obj: "PDFStudyMaterial", file_bytes: bytes) -> int:
    """
    Full pipeline: extract text → chunk → embed → upsert to Pinecone.

    Updates pdf_obj.pinecone_id, is_indexed, chunk_count, updated_by and saves.
    Returns the number of chunks indexed (0 if no extractable text).
    """
    if not HAS_FITZ:
        raise RuntimeError("PyMuPDF is not installed. Run:  pip install pymupdf")

    # ── Extract text ──────────────────────────────────────────────────────────
    doc       = fitz.open(stream=file_bytes, filetype="pdf")
    full_text = "\n".join(page.get_text() for page in doc)
    doc.close()

    if not full_text.strip():
        logger.warning(
            "PDF %s ('%s') has no extractable text — skipping indexing.",
            pdf_obj.id, pdf_obj.title,
        )
        return 0

    # ── Chunk ─────────────────────────────────────────────────────────────────
    chunks    = _chunk_text(full_text)
    namespace = f"pdf_{pdf_obj.id}"

    # ── Embed + upsert in batches ─────────────────────────────────────────────
    vectors: list[dict] = []
    for i in range(0, len(chunks), BATCH_SIZE):
        batch      = chunks[i : i + BATCH_SIZE]
        embeddings = _embed_passages(batch)
        for j, (text, emb) in enumerate(zip(batch, embeddings)):
            vectors.append({
                "id":     f"{namespace}_chunk_{i + j}",
                "values": emb,
                "metadata": {
                    "pdf_id":    pdf_obj.id,
                    "pdf_title": pdf_obj.title,
                    "chunk_idx": i + j,
                    "text":      text,
                },
            })

    _index.upsert(vectors=vectors, namespace=namespace)

    # ── Update DB record ──────────────────────────────────────────────────────
    pdf_obj.pinecone_id = namespace
    pdf_obj.is_indexed  = True
    pdf_obj.chunk_count = len(chunks)
    pdf_obj.updated_by  = None  # background thread — no user context
    pdf_obj.save(update_fields=[
        "pinecone_id", "is_indexed", "chunk_count", "updated_at",
    ])

    logger.info(
        "Indexed PDF %s ('%s') → %d chunks in namespace '%s'.",
        pdf_obj.id, pdf_obj.title, len(chunks), namespace,
    )
    return len(chunks)


# ─────────────────────────────────────────────────────────────────────────────
# 5.  Query PDF  (Pinecone retrieval + Gemini answer)
# ─────────────────────────────────────────────────────────────────────────────

TOP_K = 5

def query_pdf(pdf_obj: "PDFStudyMaterial", question: str) -> dict:
    """
    1. Embed the question with llama-text-embed-v2 (query mode).
    2. Retrieve top-K matching chunks from Pinecone.
    3. Pass context + question to Gemini via the new google-genai SDK.
    4. Return answer dict with metadata.

    Returns:
        {
            "answer":     str,
            "tokens":     int,
            "latency_ms": int,
            "sources":    list[str],
        }
    """
    if not pdf_obj.is_indexed:
        return {
            "answer":     "This PDF has not been indexed yet. Please wait a moment and try again.",
            "tokens":     0,
            "latency_ms": 0,
            "sources":    [],
        }

    t0 = time.monotonic()

    # ── Step 1: embed question ────────────────────────────────────────────────
    q_vec = _embed_query(question)

    # ── Step 2: retrieve from Pinecone ────────────────────────────────────────
    results = _index.query(
        vector=q_vec,
        top_k=TOP_K,
        namespace=pdf_obj.pinecone_id,
        include_metadata=True,
    )
    matches       = results.get("matches", [])
    context_texts = [
        m["metadata"]["text"]
        for m in matches
        if m.get("metadata") and m["metadata"].get("text")
    ]

    if not context_texts:
        return {
            "answer":     "I could not find relevant information in this PDF for your question.",
            "tokens":     0,
            "latency_ms": 0,
            "sources":    [],
        }

    context = "\n\n---\n\n".join(context_texts)

    # ── Step 3: ask Gemini (new google-genai SDK) ─────────────────────────────
    prompt = (
        f"Context excerpts from the study material titled '{pdf_obj.title}':\n\n"
        f"{context}\n\n"
        f"Student's question: {question}"
    )

    try:
        response = _gemini_client.models.generate_content(
            model=GEMINI_MODEL,
            contents=prompt,
            config=_GEMINI_CONFIG,
        )
        answer = response.text.strip()
        try:
            tokens = response.usage_metadata.total_token_count
        except AttributeError:
            tokens = 0
    except Exception as exc:
        error_str = str(exc)
        latency = int((time.monotonic() - t0) * 1000)
        # 429 quota exceeded — return a clean message instead of crashing
        if "429" in error_str or "RESOURCE_EXHAUSTED" in error_str:
            return {
                "answer":     (
                    "The AI is temporarily unavailable due to rate limits. "
                    "Please wait a minute and try again. "
                    "(Gemini free tier: 15 requests/minute, 1500/day)"
                ),
                "tokens":     0,
                "latency_ms": latency,
                "sources":    [m["metadata"].get("text", "")[:200] for m in matches],
            }
        # Any other Gemini error
        logger.error("Gemini API error: %s", exc)
        return {
            "answer":     "AI service error. Please try again later.",
            "tokens":     0,
            "latency_ms": latency,
            "sources":    [],
        }

    latency = int((time.monotonic() - t0) * 1000)

    return {
        "answer":     answer,
        "tokens":     tokens,
        "latency_ms": latency,
        "sources":    [m["metadata"].get("text", "")[:200] for m in matches],
    }