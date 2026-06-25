# notifications/views.py
"""
URL layout
──────────
GET    /api/notifications/              list
POST   /api/notifications/              create  (admin only)
GET    /api/notifications/<pk>/         retrieve
PATCH  /api/notifications/<pk>/         update  (admin – owner only)
DELETE /api/notifications/<pk>/         destroy (admin – owner only)
"""

from rest_framework import status, viewsets
from rest_framework.exceptions import PermissionDenied
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response

from .models import Notification
from .permissions import (
    CanViewNotification,
    IsAdminRole,
    IsNotificationOwner,
    _get_admin_department,
    _get_student_dept_sem,
)
from .serializers import NotificationSerializer


class NotificationViewSet(viewsets.ModelViewSet):
    """
    Single ViewSet that serves both admin and student roles.

    Queryset scoping (list / retrieve):
      Admin   → only notifications where department == their department
      Student → only notifications where department == theirs AND
                semester == theirs

    Create / Update / Delete:
      Admin only.
      department is auto-filled; admin cannot change it to another dept.
    """

    serializer_class = NotificationSerializer
    http_method_names = ["get", "post", "patch", "delete", "head", "options"]

    # ── Permission wiring ─────────────────────────────────────────────────

    def get_permissions(self):
        if self.action in ("create",):
            return [IsAuthenticated(), IsAdminRole()]

        if self.action in ("update", "partial_update", "destroy"):
            return [IsAuthenticated(), IsAdminRole(), IsNotificationOwner()]

        # list / retrieve → any authenticated user; object-level via CanViewNotification
        return [IsAuthenticated(), CanViewNotification()]

    # ── Queryset scoping ──────────────────────────────────────────────────

    def get_queryset(self):
        user = self.request.user
        role = getattr(user, "role", None)

        if role == "admin":
            dept = _get_admin_department(user)
            if not dept:
                return Notification.objects.none()
            return Notification.objects.filter(department__iexact=dept)

        if role == "student":
            dept, sem = _get_student_dept_sem(user)
            if not dept or not sem:
                return Notification.objects.none()
            return Notification.objects.filter(
                department__iexact=dept,
                semester=int(sem),
            )

        return Notification.objects.none()

    # ── Create ────────────────────────────────────────────────────────────

    def perform_create(self, serializer):
        dept = _get_admin_department(self.request.user)
        if not dept:
            raise PermissionDenied(
                "Your admin profile has no department set. "
                "Please contact a superadmin."
            )
        serializer.save(
            department = dept,
            created_by = self.request.user,
            updated_by = self.request.user,
        )

    # ── Update (PATCH) ────────────────────────────────────────────────────

    def perform_update(self, serializer):
        # Prevent changing department on update
        serializer.save(
            department = serializer.instance.department,   # lock it
            updated_by = self.request.user,
        )

    # ── Destroy ───────────────────────────────────────────────────────────

    def perform_destroy(self, instance):
        # IsNotificationOwner already verified ownership in get_permissions
        instance.delete()

    # ── Retrieve: extra object-level check for students ───────────────────

    def retrieve(self, request, *args, **kwargs):
        instance = self.get_object()   # triggers CanViewNotification
        serializer = self.get_serializer(instance)
        return Response(serializer.data)