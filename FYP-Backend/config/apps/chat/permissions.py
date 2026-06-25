# chat/permissions.py
from rest_framework.permissions import BasePermission, SAFE_METHODS


class IsStudentRole(BasePermission):
    """Allow only users with role='student'."""
    message = "Only students can perform this action."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == "student"
        )


class IsAdminRole(BasePermission):
    """Allow only users with role='admin'."""
    message = "Only admins can perform this action."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and request.user.role == "admin"
        )


class IsChatParticipant(BasePermission):
    """
    View-level:  any authenticated user passes (role checked at object level).
    Object-level:
      • Student  → only their own chat / messages
      • Admin    → only chats whose department is in their AdminDepartment list
    """
    message = "You are not a participant in this chat."

    # ── view-level: let authentication handle the gate; role is checked below ──
    def has_permission(self, request, view):
        return bool(request.user and request.user.is_authenticated)

    # ── object-level ──────────────────────────────────────────────────────────
    def has_object_permission(self, request, view, obj):
        from .models import Chat, AdminDepartment

        # Resolve to a Chat whether obj is Chat or Message
        chat = obj if isinstance(obj, Chat) else obj.chat

        if request.user.role == "student":
            return chat.student == request.user

        # Admin: must manage the chat's department
        return AdminDepartment.objects.filter(
            admin=request.user,
            department=chat.department,
        ).exists()


class IsMessageSender(BasePermission):
    """Only the sender can edit or delete their own message."""
    message = "You can only modify your own messages."

    def has_object_permission(self, request, view, obj):
        if request.method in SAFE_METHODS:
            return True
        return obj.sender == request.user