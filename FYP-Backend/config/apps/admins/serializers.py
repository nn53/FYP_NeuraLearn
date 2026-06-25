from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import AdminProfile

User = get_user_model()


class AuditUserSerializer(serializers.ModelSerializer):
    """Minimal read-only representation for audit fields."""
    class Meta:
        model  = User
        fields = ['id', 'username', 'email']


class AdminSerializer(serializers.ModelSerializer):
    created_by = AuditUserSerializer(read_only=True)
    updated_by = AuditUserSerializer(read_only=True)

    class Meta:
        model  = AdminProfile
        fields = [
            'id', 'user', 'department',
            'created_at', 'created_by',
            'updated_at', 'updated_by',
        ]
        read_only_fields = ['created_at', 'updated_at', 'created_by', 'updated_by']