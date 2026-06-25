# config/apps/chat/serializers.py
from rest_framework import serializers
from django.contrib.auth import get_user_model
from .models import Chat, Message, AdminDepartment

User = get_user_model()


# ─── AdminDepartment ──────────────────────────────────────────────────────────

class AdminDepartmentSerializer(serializers.ModelSerializer):
    admin_username = serializers.CharField(source="admin.username", read_only=True)

    class Meta:
        model  = AdminDepartment
        fields = [
            "id", "admin", "admin_username", "department",
            "created_at", "created_by", "updated_at", "updated_by",
        ]
        read_only_fields = ["admin", "created_at", "created_by", "updated_at", "updated_by"]


# ─── Message ──────────────────────────────────────────────────────────────────

class MessageSerializer(serializers.ModelSerializer):
    sender_username   = serializers.CharField(source="sender.username",  read_only=True)
    sender_role       = serializers.CharField(source="sender.role",      read_only=True)
    attachment_url    = serializers.SerializerMethodField()
    created_by_name   = serializers.CharField(source="created_by.username", read_only=True)
    updated_by_name   = serializers.CharField(source="updated_by.username", read_only=True)

    class Meta:
        model  = Message
        fields = [
            "id",
            "chat",
            # Sender
            "sender", "sender_username", "sender_role",
            # Content
            "content",
            "attachment", "attachment_url", "original_filename",
            # Status
            "is_read",
            "timestamp",
            # Audit
            "created_at", "created_by", "created_by_name",
            "updated_at", "updated_by", "updated_by_name",
        ]
        read_only_fields = [
            "chat", "sender",
            "is_read", "timestamp",
            "created_at", "created_by",
            "updated_at", "updated_by",
        ]

    def get_attachment_url(self, obj):
        if obj.attachment:
            request = self.context.get("request")
            return request.build_absolute_uri(obj.attachment.url) if request else obj.attachment.url
        return None

    def validate(self, data):
        if not data.get("content", "").strip() and not data.get("attachment"):
            raise serializers.ValidationError(
                "Message must have text content or an attachment."
            )
        return data


class MessageUpdateSerializer(serializers.ModelSerializer):
    """Only content is editable after sending — attachments are immutable."""

    class Meta:
        model  = Message
        fields = ["content"]

    def validate_content(self, value):
        if not value.strip() and not self.instance.attachment:
            raise serializers.ValidationError(
                "Content cannot be empty unless an attachment exists."
            )
        return value


# ─── Chat ─────────────────────────────────────────────────────────────────────

class ChatSerializer(serializers.ModelSerializer):
    # BUG FIX: expose student's first_name + last_name so the frontend can
    # show a real name instead of falling back to the department string.
    student_username   = serializers.CharField(source="student.username",    read_only=True)
    student_full_name  = serializers.SerializerMethodField()
    student_email      = serializers.CharField(source="student.email",       read_only=True)
    admin_username     = serializers.CharField(source="admin.username",      read_only=True)
    last_message       = serializers.SerializerMethodField()
    unread_count       = serializers.SerializerMethodField()
    created_by_name    = serializers.CharField(source="created_by.username", read_only=True)
    updated_by_name    = serializers.CharField(source="updated_by.username", read_only=True)

    class Meta:
        model  = Chat
        fields = [
            "id",
            "student", "student_username", "student_full_name", "student_email",
            "admin",   "admin_username",
            "department", "semester",
            "is_closed",
            "last_message", "unread_count",
            "created_at", "created_by", "created_by_name",
            "updated_at", "updated_by", "updated_by_name",
        ]
        read_only_fields = [
            "student", "admin", "department", "semester",
            "created_at", "created_by",
            "updated_at", "updated_by",
        ]

    def get_student_full_name(self, obj):
        """Return 'First Last' or fall back to username."""
        full = f"{obj.student.first_name} {obj.student.last_name}".strip()
        return full if full else obj.student.username

    def get_last_message(self, obj):
        last = obj.messages.order_by("-timestamp").first()
        if not last:
            return None
        return {
            "id":              last.pk,
            "content":         last.content[:100] if last.content else "",
            "has_attachment":  bool(last.attachment),
            "sender_username": last.sender.username,
            "sender_role":     last.sender.role,
            "timestamp":       last.timestamp,
        }

    def get_unread_count(self, obj):
        request = self.context.get("request")
        if request:
            return obj.messages.filter(is_read=False).exclude(sender=request.user).count()
        return 0


class StartChatSerializer(serializers.Serializer):
    """
    Payload for POST /api/chat/start/

    BUG FIX: department and semester are now OPTIONAL in the body because
    StartChatView resolves them from the student's profile first.
    They are only read from the body as a fallback (dev / no-profile edge-case).
    The only required body fields are message and/or attachment.
    """
    department = serializers.CharField(max_length=150, required=False, allow_blank=True)
    semester   = serializers.IntegerField(min_value=1, max_value=8, required=False)
    message    = serializers.CharField(required=False, allow_blank=True)
    attachment = serializers.FileField(required=False)

    def validate(self, data):
        # Message/attachment validation happens in the view after profile lookup,
        # because an empty body is valid when just opening an existing chat.
        return data