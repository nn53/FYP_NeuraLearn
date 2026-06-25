from rest_framework import serializers
from .models import AISummary


class SummaryListSerializer(serializers.ModelSerializer):
    """Matches frontend SummaryListItem interface."""

    class Meta:
        model = AISummary
        fields = [
            "id",
            "title",
            "source_type",
            "topic",
            "generation_status",
            "cloudinary_url",
            "vector_chunk_count",
            "created_at",
            "updated_at",
        ]
        read_only_fields = fields


class SummaryDetailSerializer(serializers.ModelSerializer):
    """Matches frontend SummaryDetail interface (extends SummaryListItem)."""

    source_material_id = serializers.IntegerField(
        source="source_material.id", read_only=True, allow_null=True
    )

    class Meta:
        model = AISummary
        fields = [
            "id",
            "title",
            "source_type",
            "topic",
            "generation_status",
            "cloudinary_url",
            "vector_chunk_count",
            "created_at",
            "updated_at",
            # detail-only fields
            "extra_instructions",
            "content",
            "key_points",
            "source_material_id",
            "cloudinary_public_id",
            "created_by",
            "updated_by",
        ]
        read_only_fields = fields


class GenerateFromMaterialSerializer(serializers.Serializer):
    """POST /api/summaries/generate/file/ — use existing material."""
    material_id         = serializers.IntegerField(required=False, allow_null=True)
    title               = serializers.CharField(max_length=255, required=False, allow_blank=True)
    extra_instructions  = serializers.CharField(required=False, allow_blank=True)


class GenerateFromTopicSerializer(serializers.Serializer):
    """POST /api/summaries/generate/topic/"""
    topic               = serializers.CharField(max_length=255)
    title               = serializers.CharField(max_length=255, required=False, allow_blank=True)
    extra_instructions  = serializers.CharField(required=False, allow_blank=True)


class RenameSummarySerializer(serializers.Serializer):
    title = serializers.CharField(max_length=255)


class QueryVectorsSerializer(serializers.Serializer):
    question   = serializers.CharField()
    summary_id = serializers.IntegerField(required=False, allow_null=True)