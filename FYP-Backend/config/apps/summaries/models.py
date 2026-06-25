from django.db import models
from django.contrib.auth import get_user_model
from apps.materials.models import Material

User = get_user_model()


class AISummary(models.Model):

    SOURCE_TYPE_CHOICES = [
        ("topic", "Topic"),
        ("pdf",   "PDF Material"),
        ("file",  "Uploaded File"),
    ]

    STATUS_CHOICES = [
        ("pending", "Pending"),
        ("done",    "Done"),
        ("failed",  "Failed"),
    ]

    # ── Core fields (match frontend SummaryListItem / SummaryDetail) ──────
    title               = models.CharField(max_length=255, blank=True)
    source_type         = models.CharField(max_length=10, choices=SOURCE_TYPE_CHOICES, default="pdf")
    topic               = models.CharField(max_length=255, blank=True)   # used when source_type="topic"
    generation_status   = models.CharField(max_length=10, choices=STATUS_CHOICES, default="pending")

    # ── Content ───────────────────────────────────────────────────────────
    content             = models.TextField(blank=True)
    key_points          = models.JSONField(default=list, blank=True)     # list[str]
    extra_instructions  = models.TextField(blank=True)

    # ── Source material (optional — null when source_type="topic") ────────
    source_material     = models.ForeignKey(
        Material,
        on_delete=models.SET_NULL,
        null=True, blank=True,
        related_name="ai_summaries",
    )

    # ── Cloudinary (for saved PDF of the summary) ─────────────────────────
    cloudinary_url       = models.URLField(max_length=1024, blank=True)
    cloudinary_public_id = models.CharField(max_length=512, blank=True)

    # ── Vector DB ─────────────────────────────────────────────────────────
    vector_chunk_count  = models.PositiveIntegerField(default=0)

    # ── Ownership / audit ─────────────────────────────────────────────────
    generated_by = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="ai_summaries",
    )
    created_by   = models.CharField(max_length=255, blank=True, null=True)
    updated_by   = models.CharField(max_length=255, blank=True, null=True)
    created_at   = models.DateTimeField(auto_now_add=True)
    updated_at   = models.DateTimeField(auto_now=True)

    class Meta:
        db_table = "summaries_aisummary"
        ordering = ["-created_at"]

    def __str__(self) -> str:
        return f"[{self.source_type}] {self.title or self.topic} by {self.generated_by.username}"