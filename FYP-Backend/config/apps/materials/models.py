# apps/materials/models.py
# 
# CHANGED: file field is now URLField (Cloudinary URL stored as string)
# instead of FileField — Cloudinary handles storage, not local disk.

from django.db import models
from django.conf import settings

User = settings.AUTH_USER_MODEL


class Material(models.Model):
    title       = models.CharField(max_length=255)
    description = models.TextField(blank=True)

    # ── Cloudinary storage (NOT a local FileField) ────────────────────────────
    file              = models.URLField(max_length=1024, blank=True)   # Cloudinary secure_url
    cloudinary_id     = models.CharField(max_length=512, blank=True)   # for deletion
    original_filename = models.CharField(max_length=512, blank=True)   # e.g. 'calculus_notes.pdf'

    # ── Pinecone indexing ─────────────────────────────────────────────────────
    pinecone_id     = models.CharField(max_length=512, blank=True)  # namespace "pdf_<id>"
    is_indexed      = models.BooleanField(default=False)
    chunk_count     = models.PositiveIntegerField(default=0)

    subject         = models.CharField(max_length=100)
    semester        = models.IntegerField(default=0)   # 0 = student personal
    is_approved     = models.BooleanField(default=False)

    # ── Audit / ownership ─────────────────────────────────────────────────────
    uploaded_by = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name="materials_uploaded",
    )
    created_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True,
        related_name="materials_created",
    )
    updated_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True,
        related_name="materials_updated",
    )
    created_at  = models.DateTimeField(auto_now_add=True)
    updated_at  = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"{self.title} (Sem {self.semester})"