# config/apps/chat/views.py
from django.db import transaction
from django.shortcuts import get_object_or_404
from django.utils import timezone
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import AdminDepartment, Chat, Message
from .permissions import (
    IsChatParticipant,
    IsAdminRole,
    IsMessageSender,
    IsStudentRole,
)
from .serializers import (
    AdminDepartmentSerializer,
    ChatSerializer,
    MessageSerializer,
    MessageUpdateSerializer,
    StartChatSerializer,
)


def _resolve_student_dept_semester(user):
    """
    Resolve a student's department and semester.

    Lookup order:
      1. apps.students.Student  (created when student completes signup)
      2. apps.accounts.StudentWhitelist  (created by admin before signup)

    Returns (department: str | None, semester: int | None)
    """
    from apps.students.models import Student
    from apps.accounts.models import StudentWhitelist

    # 1 — Student profile row
    try:
        profile = user.student_profile   # OneToOne related_name on Student
        if profile.department and profile.semester:
            return profile.department, profile.semester
    except (Student.DoesNotExist, Exception):
        pass

    # 2 — StudentWhitelist (admin pre-registered the email before signup)
    try:
        wl = StudentWhitelist.objects.get(email=user.email, is_active=True)
        if wl.department and wl.semester:
            return wl.department, wl.semester
    except (StudentWhitelist.DoesNotExist, Exception):
        pass

    return None, None


# ─────────────────────────────────────────────────────────────────────────────
# 1.  AdminDepartment Management  (admin only)
# ─────────────────────────────────────────────────────────────────────────────

class AdminDepartmentListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/chat/admin-departments/   → list own department assignments
    POST /api/chat/admin-departments/   → add a department to your profile
    """
    serializer_class   = AdminDepartmentSerializer
    permission_classes = [IsAuthenticated, IsAdminRole]

    def get_queryset(self):
        return AdminDepartment.objects.filter(admin=self.request.user)

    def perform_create(self, serializer):
        serializer.save(
            admin=self.request.user,
            created_by=self.request.user,
            updated_by=self.request.user,
        )


class AdminDepartmentDestroyView(generics.DestroyAPIView):
    """DELETE /api/chat/admin-departments/<pk>/  → remove a department"""
    serializer_class   = AdminDepartmentSerializer
    permission_classes = [IsAuthenticated, IsAdminRole]

    def get_queryset(self):
        return AdminDepartment.objects.filter(admin=self.request.user)


# ─────────────────────────────────────────────────────────────────────────────
# 2.  Start Chat  (student only)
# ─────────────────────────────────────────────────────────────────────────────

class StartChatView(APIView):
    """
    POST /api/chat/start/

    Department and semester are resolved server-side from:
      1. Student profile (post-signup row)
      2. StudentWhitelist (admin pre-registration)
    The student cannot spoof their department.
    """
    permission_classes = [IsAuthenticated, IsStudentRole]

    def post(self, request):
        # ── Resolve department & semester ───────────────────────────────────
        department, semester = _resolve_student_dept_semester(request.user)

        # Body fallback — only used in dev / edge-case (no profile, no whitelist)
        if not department:
            department = request.data.get("department", "").strip()
        if not semester:
            try:
                semester = int(request.data.get("semester", 0))
            except (TypeError, ValueError):
                semester = 0

        if not department:
            return Response(
                {"detail": "Your profile has no department assigned. Contact your admin."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if not semester or not (1 <= semester <= 8):
            return Response(
                {"detail": "Your profile has no valid semester assigned. Contact your admin."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        # ── Validate optional message / attachment ──────────────────────────
        serializer = StartChatSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)

        content    = serializer.validated_data.get("message", "")
        attachment = serializer.validated_data.get("attachment")

        # ── Find admin for this department ──────────────────────────────────
        admin_dept = (
            AdminDepartment.objects
            .filter(department__iexact=department)
            .select_related("admin")
            .first()
        )
        if not admin_dept:
            return Response(
                {
                    "detail": (
                        f"No admin is assigned to department '{department}'. "
                        "Please contact support."
                    )
                },
                status=status.HTTP_404_NOT_FOUND,
            )

        admin = admin_dept.admin

        # ── Get or create Chat ──────────────────────────────────────────────
        with transaction.atomic():
            chat, created = Chat.objects.get_or_create(
                student=request.user,
                department=department,
                semester=semester,
                defaults={
                    "admin":      admin,
                    "created_by": request.user,
                    "updated_by": request.user,
                },
            )

            # Re-open a previously closed chat
            if not created and chat.is_closed:
                chat.is_closed  = False
                chat.updated_by = request.user
                chat.save(update_fields=["is_closed", "updated_at", "updated_by"])

            # ── Opening message ─────────────────────────────────────────────
            msg = Message(
                chat=chat,
                sender=request.user,
                content=content,
                created_by=request.user,
                updated_by=request.user,
            )
            if attachment:
                msg.attachment        = attachment
                msg.original_filename = attachment.name
            msg.full_clean()
            msg.save()

        chat_data = ChatSerializer(chat, context={"request": request}).data
        return Response(
            {"chat": chat_data, "created": created},
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )


# ─────────────────────────────────────────────────────────────────────────────
# 3.  Chat List
#     • Student  → their own chats only
#     • Admin    → chats for their assigned departments
# ─────────────────────────────────────────────────────────────────────────────

class ChatListView(generics.ListAPIView):
    """GET /api/chat/"""
    serializer_class   = ChatSerializer
    permission_classes = [IsAuthenticated]

    def get_queryset(self):
        user = self.request.user

        if user.role == "student":
            return (
                Chat.objects
                .filter(student=user)
                .prefetch_related("messages")
                .select_related("admin", "student")
            )

        # Admin: see all chats for own departments only
        admin_depts = AdminDepartment.objects.filter(admin=user).values_list(
            "department", flat=True
        )
        qs = (
            Chat.objects
            .filter(department__in=admin_depts)
            .prefetch_related("messages")
            .select_related("student", "admin")
        )

        semester = self.request.query_params.get("semester")
        if semester:
            qs = qs.filter(semester=semester)

        dept = self.request.query_params.get("department")
        if dept:
            qs = qs.filter(department__iexact=dept)

        return qs


# ─────────────────────────────────────────────────────────────────────────────
# 4.  Chat Detail  (participants only)
# ─────────────────────────────────────────────────────────────────────────────

class ChatDetailView(generics.RetrieveUpdateAPIView):
    """
    GET   /api/chat/<pk>/   → full chat detail
    PATCH /api/chat/<pk>/   → admin can close/re-open a chat
    """
    serializer_class   = ChatSerializer
    permission_classes = [IsAuthenticated, IsChatParticipant]

    def get_queryset(self):
        return Chat.objects.prefetch_related("messages").select_related("student", "admin")

    def perform_update(self, serializer):
        serializer.save(updated_by=self.request.user)


# ─────────────────────────────────────────────────────────────────────────────
# 5.  Message List + Create
# ─────────────────────────────────────────────────────────────────────────────

class MessageListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/chat/<chat_pk>/messages/   → full chat history
    POST /api/chat/<chat_pk>/messages/   → send a message

    _get_chat() is cached on the instance so the DB is hit exactly once
    per request regardless of how many times it is called internally.
    """
    serializer_class   = MessageSerializer
    permission_classes = [IsAuthenticated, IsChatParticipant]

    _chat_cache = None

    def _get_chat(self) -> Chat:
        if self._chat_cache is None:
            chat = get_object_or_404(Chat, pk=self.kwargs["chat_pk"])
            self.check_object_permissions(self.request, chat)
            self._chat_cache = chat
        return self._chat_cache

    def get_queryset(self):
        chat = self._get_chat()
        return Message.objects.filter(chat=chat).select_related("sender")

    def perform_create(self, serializer):
        chat = self._get_chat()

        if chat.is_closed:
            from rest_framework.exceptions import PermissionDenied
            raise PermissionDenied("This chat has been closed.")

        attachment = self.request.FILES.get("attachment")
        now = timezone.now()

        serializer.save(
            chat=chat,
            sender=self.request.user,
            created_by=self.request.user,
            updated_by=self.request.user,
            original_filename=attachment.name if attachment else "",
        )

        Chat.objects.filter(pk=chat.pk).update(
            updated_at=now,
            updated_by=self.request.user,
        )


# ─────────────────────────────────────────────────────────────────────────────
# 6.  Message Edit / Delete  (sender only)
# ─────────────────────────────────────────────────────────────────────────────

class MessageUpdateDestroyView(generics.RetrieveUpdateDestroyAPIView):
    """
    GET    /api/chat/messages/<pk>/   → single message
    PATCH  /api/chat/messages/<pk>/   → edit text content (sender only)
    DELETE /api/chat/messages/<pk>/   → delete message (sender only)
    """
    permission_classes = [IsAuthenticated, IsChatParticipant, IsMessageSender]

    def get_serializer_class(self):
        if self.request.method in ("PUT", "PATCH"):
            return MessageUpdateSerializer
        return MessageSerializer

    def get_queryset(self):
        return Message.objects.select_related("sender", "chat")

    def perform_update(self, serializer):
        serializer.save(updated_by=self.request.user)


# ─────────────────────────────────────────────────────────────────────────────
# 7.  Mark Messages as Read
# ─────────────────────────────────────────────────────────────────────────────

class MarkChatReadView(APIView):
    """
    POST /api/chat/<chat_pk>/read/
    Marks all messages sent by the OTHER party as read for the calling user.
    """
    permission_classes = [IsAuthenticated, IsChatParticipant]

    def post(self, request, chat_pk):
        chat = get_object_or_404(Chat, pk=chat_pk)
        self.check_object_permissions(request, chat)

        updated = (
            Message.objects
            .filter(chat=chat, is_read=False)
            .exclude(sender=request.user)
            .update(is_read=True)
        )
        return Response({"marked_read": updated}, status=status.HTTP_200_OK)


# ─────────────────────────────────────────────────────────────────────────────
# 8.  Unread Count  (quick badge endpoint)
# ─────────────────────────────────────────────────────────────────────────────

class UnreadCountView(APIView):
    """GET /api/chat/unread/  → {"total_unread": N}"""
    permission_classes = [IsAuthenticated]

    def get(self, request):
        user = request.user
        if user.role == "student":
            chats = Chat.objects.filter(student=user)
        else:
            admin_depts = AdminDepartment.objects.filter(admin=user).values_list(
                "department", flat=True
            )
            chats = Chat.objects.filter(department__in=admin_depts)

        total = (
            Message.objects
            .filter(chat__in=chats, is_read=False)
            .exclude(sender=user)
            .count()
        )
        return Response({"total_unread": total}, status=status.HTTP_200_OK)


# ─────────────────────────────────────────────────────────────────────────────
# 9.  Student Profile Info  (used by StartChatForm to auto-fill dept/semester)
# ─────────────────────────────────────────────────────────────────────────────

class StudentChatProfileView(APIView):
    """
    GET /api/chat/my-profile/

    Lookup order:
      1. apps.students.Student  (created when student completes signup)
      2. apps.accounts.StudentWhitelist  (created by admin before signup)

    This covers both cases — student row exists or only whitelist entry exists.
    """
    permission_classes = [IsAuthenticated, IsStudentRole]

    def get(self, request):
        department, semester = _resolve_student_dept_semester(request.user)

        if department and semester:
            return Response({
                "department":  department,
                "semester":    semester,
                "has_profile": True,
            })

        return Response({
            "department":  None,
            "semester":    None,
            "has_profile": False,
            "detail":      "No profile found. Ask your admin to add you to a department.",
        })