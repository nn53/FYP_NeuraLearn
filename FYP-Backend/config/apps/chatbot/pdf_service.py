import logging

import cloudinary
import cloudinary.uploader
import pdfplumber
from pinecone import Pinecone
from google import genai

from django.conf import settings

logger = logging.getLogger(__name__)


# ─────────────────────────────────────────────────────────────────────────────
# Clients
# ─────────────────────────────────────────────────────────────────────────────

def _get_gemini_client():
    return genai.Client(api_key=settings.GEMINI_API_KEY)


def _get_pinecone_index():
    pc = Pinecone(api_key=settings.PINECONE_API_KEY)
    return pc.Index(settings.PINECONE_INDEX_NAME)


# ─────────────────────────────────────────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────────────────────────────────────────

def _get_embedding(text: str) -> list:
    """
    Get text embedding using Gemini embedding model.
    Used during indexing in upload_pdf_and_index().
    """
    client = _get_gemini_client()
    response = client.models.embed_content(
        model="models/text-embedding-004",
        contents=text,
    )
    return response.embeddings[0].values


def _get_query_embedding(text: str) -> list:
    """
    Get embedding for querying Pinecone.

    The vectors in Pinecone are in namespaces pdf_37, pdf_38, pdf_39
    with dimension=1024. This means they were indexed using a 1024-dim model
    (Pinecone's llama-text-embed-v2 or similar), NOT Gemini text-embedding-004
    which produces 768-dim vectors.

    We use Pinecone inference to embed the query — same model used at index time.
    """
    pc = Pinecone(api_key=settings.PINECONE_API_KEY)
    embed_model = getattr(settings, 'PINECONE_EMBED_MODEL', 'llama-text-embed-v2')
    response = pc.inference.embed(
        model      = embed_model,
        inputs     = [text],
        parameters = {"input_type": "query", "truncate": "END"},
    )
    return response[0].values


def _chunk_text(text: str, chunk_size: int = 500, overlap: int = 50) -> list:
    """Split text into overlapping word-based chunks."""
    words = text.split()
    chunks = []
    i = 0
    while i < len(words):
        chunk = ' '.join(words[i:i + chunk_size])
        chunks.append(chunk)
        i += chunk_size - overlap
    return [c for c in chunks if c.strip()]


# ─────────────────────────────────────────────────────────────────────────────
# Public API
# ─────────────────────────────────────────────────────────────────────────────

def upload_pdf_and_index(pdf_file, session_id: int, user_id: int) -> dict:
    """
    1. Upload PDF to Cloudinary.
    2. Extract text with pdfplumber.
    3. Chunk → embed with Gemini → upsert to Pinecone.
    """
    # ── 1. Upload to Cloudinary ──────────────────────────────────
    upload_result = cloudinary.uploader.upload(
        pdf_file,
        resource_type="raw",
        folder=f"neuralearn/pdfs/user_{user_id}",
        public_id=f"session_{session_id}_{pdf_file.name}",
        overwrite=True,
    )
    cloudinary_url = upload_result["secure_url"]
    logger.info(f"PDF uploaded to Cloudinary: {cloudinary_url}")

    # ── 2. Extract text ──────────────────────────────────────────
    pdf_file.seek(0)
    full_text  = ""
    page_count = 0

    with pdfplumber.open(pdf_file) as pdf:
        page_count = len(pdf.pages)
        for page in pdf.pages:
            text = page.extract_text()
            if text:
                full_text += text + "\n"

    if not full_text.strip():
        logger.warning(f"No extractable text in PDF for session {session_id}")
        return {
            "cloudinary_url": cloudinary_url,
            "page_count":     page_count,
            "chunk_count":    0,
            "warning":        "No extractable text found in PDF. Scanned PDFs are not supported yet.",
        }

    # ── 3. Chunk + embed + upsert ────────────────────────────────
    chunks = _chunk_text(full_text)
    index  = _get_pinecone_index()

    vectors = []
    for i, chunk in enumerate(chunks):
        try:
            embedding = _get_embedding(chunk)
        except Exception as e:
            logger.error(f"Embedding failed for chunk {i}: {e}")
            continue

        vectors.append({
            "id":     f"session_{session_id}_chunk_{i}",
            "values": embedding,
            "metadata": {
                "session_id":  session_id,
                "user_id":     user_id,
                "chunk_index": i,
                "text":        chunk,
                "source_url":  cloudinary_url,
            },
        })

    batch_size = 100
    for start in range(0, len(vectors), batch_size):
        index.upsert(vectors=vectors[start:start + batch_size])

    logger.info(f"Indexed {len(vectors)} chunks for session {session_id}")

    return {
        "cloudinary_url": cloudinary_url,
        "page_count":     page_count,
        "chunk_count":    len(vectors),
    }


def query_pdf_context(question: str, material_id: int, top_k: int = 5) -> str:
    try:
        pc    = Pinecone(api_key=settings.PINECONE_API_KEY)
        index = pc.Index(settings.PINECONE_INDEX_NAME)

        # Embed using Pinecone llama-text-embed-v2 (1024-dim — matches index)
        response = pc.inference.embed(
            model      = "llama-text-embed-v2",
            inputs     = [question],
            parameters = {"input_type": "query", "truncate": "END"},
        )
        q_vector = response[0].values

        results = index.query(
            vector           = q_vector,
            top_k            = top_k,
            namespace        = f"pdf_{material_id}",
            include_metadata = True,
        )

        chunks = [
            match.metadata.get("text", "")
            for match in results.matches
            if match.score > 0.1          # ← lowered from 0.3/0.4
            and match.metadata.get("text", "")
        ]

        if not chunks:
            logger.info(f"No chunks above threshold for material_id={material_id}")
            return ""

        logger.info(f"Retrieved {len(chunks)} chunks for material_id={material_id}")
        return "\n\n---\n\n".join(chunks)

    except Exception as exc:
        logger.error(f"Pinecone query failed for material_id={material_id}: {exc}", exc_info=True)
        return ""

def delete_pdf_vectors(session_id: int) -> None:
    """Delete all Pinecone vectors for a session."""
    try:
        index = _get_pinecone_index()
        index.delete(filter={"session_id": {"$eq": session_id}})
        logger.info(f"Deleted Pinecone vectors for session {session_id}")
    except Exception as e:
        logger.error(f"Failed to delete Pinecone vectors for session {session_id}: {e}")