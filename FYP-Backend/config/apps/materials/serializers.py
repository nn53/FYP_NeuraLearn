# apps/materials/serializers.py

from rest_framework import serializers
from .models import Material


class MaterialSerializer(serializers.ModelSerializer):
    uploaded_by_username = serializers.CharField(
        source="uploaded_by.username", read_only=True
    )
    created_by_username = serializers.CharField(
        source="created_by.username", read_only=True, default=""
    )
    updated_by_username = serializers.CharField(
        source="updated_by.username", read_only=True, default=""
    )

    class Meta:
        model  = Material
        fields = [
            "id", "title", "description",
            "file", "cloudinary_id", "original_filename",
            "pinecone_id", "is_indexed", "chunk_count",
            "subject", "semester", "is_approved",
            "uploaded_by", "uploaded_by_username",
            "created_by", "created_by_username",
            "updated_by", "updated_by_username",
            "created_at", "updated_at",
        ]
        read_only_fields = [
            "file", "cloudinary_id", "original_filename",
            "pinecone_id", "is_indexed", "chunk_count",
            "uploaded_by", "is_approved",
            "created_by", "updated_by",
            "created_at", "updated_at",
        ]