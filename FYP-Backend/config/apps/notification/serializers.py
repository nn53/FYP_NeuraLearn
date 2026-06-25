# notifications/serializers.py
from rest_framework import serializers

from .models import Notification
from .permissions import _get_admin_department


class NotificationSerializer(serializers.ModelSerializer):
    created_by_username = serializers.CharField(
        source="created_by.username", read_only=True
    )
    updated_by_username = serializers.CharField(
        source="updated_by.username", read_only=True
    )

    class Meta:
        model  = Notification
        fields = [
            "id",
            "title",
            "message",
            "department",
            "semester",
            # audit
            "created_at",
            "created_by",
            "created_by_username",
            "updated_at",
            "updated_by",
            "updated_by_username",
        ]
        read_only_fields = [
            "department",   # auto-set from admin's profile
            "created_at",
            "created_by",
            "updated_at",
            "updated_by",
        ]

    # ── Validation ────────────────────────────────────────────────────────

    def validate_semester(self, value: int) -> int:
        if not (1 <= value <= 8):
            raise serializers.ValidationError("Semester must be between 1 and 8.")
        return value

    def validate_title(self, value: str) -> str:
        if not value.strip():
            raise serializers.ValidationError("Title cannot be blank.")
        return value.strip()

    def validate_message(self, value: str) -> str:
        if not value.strip():
            raise serializers.ValidationError("Message cannot be blank.")
        return value.strip()

    def validate(self, attrs):
        """
        Extra safety: if somehow a department sneaks in, ensure it matches
        the requesting admin's department.
        """
        request = self.context.get("request")
        if request and getattr(request.user, "role", None) == "admin":
            admin_dept = _get_admin_department(request.user)
            incoming_dept = attrs.get("department")

            if incoming_dept and admin_dept:
                if incoming_dept.lower() != admin_dept.lower():
                    raise serializers.ValidationError(
                        {
                            "department": (
                                "You cannot send notifications to a different department. "
                                f"Your department: {admin_dept}."
                            )
                        }
                    )
        return attrs