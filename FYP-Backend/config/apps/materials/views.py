# apps/materials/views.py
#
# KEY FIX: MaterialCreateView now:
#   1. Accepts the raw file from the frontend
#   2. Uploads it to Cloudinary via services.upload_to_cloudinary()
#   3. Saves the DB record with the Cloudinary URL
#   4. Starts a background thread to index into Pinecone
#
# This is why nothing was appearing in Cloudinary or Pinecone before —
# the old view only saved to local disk and never called services.py.

from __future__ import annotations
import threading
import logging

from django.db.models import Q
from django.http import HttpResponse, Http404

from rest_framework import generics, permissions, status
from rest_framework.parsers import MultiPartParser, FormParser
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Material
from .serializers import MaterialSerializer
from .permissions import IsAdminRole
from .services import upload_to_cloudinary, index_pdf

import requests as http_requests

logger = logging.getLogger(__name__)


def _is_admin(user) -> bool:
    return getattr(user, "role", "") == "admin"


# ─────────────────────────────────────────────────────────────────────────────
# CREATE  →  POST /api/materials/create/
# ─────────────────────────────────────────────────────────────────────────────
class MaterialCreateView(APIView):
    """
    Accepts multipart/form-data:
        file        — the PDF (required)
        title       — display name (required)
        description — optional
        subject     — e.g. "pdf" (required)
        semester    — int, 0 for student personal uploads (required)

    Flow:
        1. Read file bytes
        2. Upload to Cloudinary  →  get secure_url + public_id
        3. Save Material row (is_indexed=False)
        4. Background thread: chunk → embed → upsert into Pinecone
        5. Return 201 immediately
    """
    parser_classes     = [MultiPartParser, FormParser]
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        file_obj = request.FILES.get("file")
        title    = request.data.get("title", "").strip()
        desc     = request.data.get("description", "").strip()
        subject  = request.data.get("subject", "pdf").strip()
        semester = request.data.get("semester", 0)

        # ── Validate ──────────────────────────────────────────────────────────
        errors = {}
        if not file_obj:
            errors["file"] = "A file is required."
        if not title:
            errors["title"] = "Title is required."
        if errors:
            return Response(errors, status=status.HTTP_400_BAD_REQUEST)

        try:
            semester = int(semester)
        except (ValueError, TypeError):
            semester = 0

        # ── Capture original filename before reading bytes ────────────────────
        original_filename = getattr(file_obj, 'name', 'upload.pdf') or 'upload.pdf'

        # ── Read bytes once (needed for both Cloudinary and Pinecone) ─────────
        file_bytes = file_obj.read()

        # ── 1. Upload to Cloudinary ───────────────────────────────────────────
        try:
            cloudinary_url, cloudinary_id = upload_to_cloudinary(file_bytes, original_filename)
        except Exception as exc:
            logger.error("Cloudinary upload failed: %s", exc)
            return Response(
                {"detail": f"File storage failed: {exc}"},
                status=status.HTTP_502_BAD_GATEWAY,
            )

        # ── 2. Save DB record ─────────────────────────────────────────────────
        user = request.user
        material = Material.objects.create(
            title         = title,
            description   = desc,
            file          = cloudinary_url,
            cloudinary_id = cloudinary_id,
            subject       = subject,
            semester      = semester,
            is_approved       = _is_admin(user),   # admin → True, student → False
            original_filename = original_filename,
            uploaded_by       = user,
            created_by        = user,
            updated_by        = user,
        )

        # ── 3. Background Pinecone indexing ───────────────────────────────────
        def _bg_index():
            try:
                index_pdf(material, file_bytes)
            except Exception as exc:
                logger.error(
                    "Pinecone indexing failed for material %s: %s",
                    material.id, exc
                )

        threading.Thread(target=_bg_index, daemon=True).start()

        out = MaterialSerializer(material, context={"request": request})
        return Response(out.data, status=status.HTTP_201_CREATED)


# ─────────────────────────────────────────────────────────────────────────────
# LIST  →  GET /api/materials/?subject=pdf&semester=3
# ─────────────────────────────────────────────────────────────────────────────
class MaterialListView(generics.ListAPIView):
    """
    Admin   → all materials
    Student → approved (admin) materials for their semester + their own uploads
    """
    serializer_class   = MaterialSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user    = self.request.user
        subject = self.request.query_params.get("subject")
        sem     = self.request.query_params.get("semester")

        if _is_admin(user):
            qs = Material.objects.select_related(
                "uploaded_by", "created_by", "updated_by"
            ).all()
        else:
            qs = Material.objects.select_related(
                "uploaded_by", "created_by", "updated_by"
            ).filter(Q(is_approved=True) | Q(uploaded_by=user))

        if subject:
            qs = qs.filter(subject=subject)

        if sem:
            try:
                sem_int = int(sem)
                qs = qs.filter(
                    Q(semester=sem_int) | Q(uploaded_by=user, is_approved=False)
                )
            except ValueError:
                pass

        return qs


# ─────────────────────────────────────────────────────────────────────────────
# PENDING  →  GET /api/materials/pending/
# ─────────────────────────────────────────────────────────────────────────────
class PendingMaterialListView(generics.ListAPIView):
    serializer_class   = MaterialSerializer
    permission_classes = [IsAdminRole]

    def get_queryset(self):
        return Material.objects.select_related(
            "uploaded_by", "created_by", "updated_by"
        ).filter(is_approved=False)


# ─────────────────────────────────────────────────────────────────────────────
# DETAIL / DELETE  →  GET|DELETE /api/materials/<pk>/
# ─────────────────────────────────────────────────────────────────────────────
class MaterialDetailView(generics.RetrieveDestroyAPIView):
    serializer_class   = MaterialSerializer
    permission_classes = [permissions.IsAuthenticated]

    def get_queryset(self):
        user = self.request.user
        if _is_admin(user):
            return Material.objects.all()
        return Material.objects.filter(
            Q(is_approved=True) | Q(uploaded_by=user)
        )

    def perform_destroy(self, instance):
        user = self.request.user
        if not _is_admin(user) and instance.uploaded_by != user:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("You can only delete your own uploads.")
        instance.delete()


# ─────────────────────────────────────────────────────────────────────────────
# APPROVE  →  POST /api/materials/<pk>/approve/
# ─────────────────────────────────────────────────────────────────────────────
class ApproveMaterialView(APIView):
    permission_classes = [IsAdminRole]

    def post(self, request, pk):
        try:
            material = Material.objects.get(pk=pk)
        except Material.DoesNotExist:
            return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)

        material.is_approved = True
        material.updated_by  = request.user
        material.save(update_fields=["is_approved", "updated_by", "updated_at"])
        return Response({"detail": "Approved."}, status=status.HTTP_200_OK)


# ─────────────────────────────────────────────────────────────────────────────
# PROXY  →  GET /api/materials/<pk>/proxy/
# Fetches PDF from Cloudinary server-side, strips X-Frame-Options,
# returns raw bytes so PDF.js can render inline.
# ─────────────────────────────────────────────────────────────────────────────
class MaterialProxyView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, pk):
        try:
            material = Material.objects.get(
                Q(pk=pk),
                Q(uploaded_by=request.user) | Q(is_approved=True),
            )
        except Material.DoesNotExist:
            raise Http404("File not found or access denied.")

        try:
            resp = http_requests.get(material.file, timeout=30, stream=True)
            resp.raise_for_status()
        except Exception as exc:
            return HttpResponse(f"Could not fetch: {exc}", status=502)

        django_resp = HttpResponse(
            resp.iter_content(chunk_size=8192),
            content_type="application/pdf",
        )
        django_resp["Content-Disposition"] = f'inline; filename="{material.title}.pdf"'
        django_resp["Cache-Control"] = "private, max-age=3600"
        # Intentionally NOT forwarding X-Frame-Options — that's the whole point
        return django_resp


# ─────────────────────────────────────────────────────────────────────────────
# AI QUERY  →  POST /api/materials/query/
# ─────────────────────────────────────────────────────────────────────────────
class MaterialQueryView(APIView):
    """
    Body: { "pdf_title": "Calculus Notes", "question": "What is integration?" }
    Finds the material by title, queries Pinecone, answers with Gemini.
    """
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        from .services import query_pdf

        pdf_title = request.data.get("pdf_title", "").strip()
        question  = request.data.get("question", "").strip()
        user      = request.user

        if not pdf_title or not question:
            return Response(
                {"detail": "pdf_title and question are required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        qs = Material.objects.filter(title__icontains=pdf_title)
        if not _is_admin(user):
            qs = qs.filter(Q(is_approved=True) | Q(uploaded_by=user))

        material = qs.first()
        if not material:
            return Response(
                {"detail": f"No PDF found matching '{pdf_title}'."},
                status=status.HTTP_404_NOT_FOUND,
            )

        if not material.is_indexed:
            return Response(
                {
                    "pdf_id":    material.id,
                    "pdf_title": material.title,
                    "answer":    "This PDF is still being indexed. Try again in a few seconds.",
                },
                status=status.HTTP_202_ACCEPTED,
            )

        result = query_pdf(material, question)

        return Response({
            "pdf_id":     material.id,
            "pdf_title":  material.title,
            "question":   question,
            "answer":     result["answer"],
            "tokens":     result["tokens"],
            "latency_ms": result["latency_ms"],
        })