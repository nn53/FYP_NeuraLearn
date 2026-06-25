# apps/pastpapers/serializers.py

from rest_framework import serializers
from .models import PastPaper


def _inline_url(raw_url: str) -> str:
    """
    Convert Cloudinary raw URL → inline viewable URL.
    /raw/upload/ → /image/upload/fl_inline/
    Browser renders the PDF instead of downloading it.
    """
    if not raw_url:
        return ""
    if "/raw/upload/" in raw_url:
        return raw_url.replace("/raw/upload/", "/image/upload/fl_inline/")
    return raw_url


def _download_url(raw_url: str, title: str) -> str:
    """
    Inject fl_attachment into Cloudinary URL → forces Save dialog with correct filename.
    """
    if not raw_url:
        return ""
    safe = (title or "past-paper").replace(" ", "_").replace("/", "_")[:60]
    if "/raw/upload/" in raw_url:
        return raw_url.replace("/raw/upload/", f"/raw/upload/fl_attachment:{safe}.pdf/")
    return raw_url


class PastPaperSerializer(serializers.ModelSerializer):
    uploaded_by_username = serializers.CharField(
        source="uploaded_by.username", read_only=True
    )
    file_name    = serializers.SerializerMethodField()
    inline_url   = serializers.SerializerMethodField()  # ← NEW: for Eye button
    download_url = serializers.SerializerMethodField()  # ← NEW: for Download button

    class Meta:
        model = PastPaper
        fields = [
            "id",
            "title",
            "subject",
            "department",
            "semester",
            "year",
            "exam_type",
            "pages",
            "file_url",
            "file_name",
            "inline_url",     # ← NEW
            "download_url",   # ← NEW
            "uploaded_by",
            "uploaded_by_username",
            "created_at",
            "updated_at",
        ]
        read_only_fields = [
            "id", "file_url", "file_name",
            "inline_url", "download_url",
            "uploaded_by", "uploaded_by_username",
            "created_at", "updated_at",
        ]

    def get_file_name(self, obj) -> str:
        return obj.file_url.split("/")[-1].split("?")[0] if obj.file_url else ""

    def get_inline_url(self, obj) -> str:
        return _inline_url(obj.file_url)

    def get_download_url(self, obj) -> str:
        return _download_url(obj.file_url, obj.title)


class PastPaperUploadSerializer(serializers.Serializer):
    """Multipart/form-data upload — admin only."""
    title       = serializers.CharField(max_length=255)
    subject     = serializers.CharField(max_length=255)
    department  = serializers.CharField(max_length=255)
    semester    = serializers.IntegerField(min_value=1, max_value=8)
    year        = serializers.IntegerField(min_value=2000, max_value=2100)
    exam_type   = serializers.ChoiceField(choices=["Final", "Midterm", "Quiz"])
    pages       = serializers.IntegerField(min_value=1)
    file        = serializers.FileField()

    def validate_file(self, value):
        if not value.name.lower().endswith(".pdf"):
            raise serializers.ValidationError("Only PDF files are allowed.")
        if value.size > 20 * 1024 * 1024:
            raise serializers.ValidationError("File size must be under 20 MB.")
        return value