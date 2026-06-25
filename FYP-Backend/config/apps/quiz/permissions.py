# quiz/permissions.py
from rest_framework.permissions import BasePermission, SAFE_METHODS


class IsAdminRole(BasePermission):
    message = "Only admins can perform this action."

    def has_permission(self, request, view):
        return bool(
            request.user and request.user.is_authenticated
            and request.user.role == 'admin'
        )


class IsStudentRole(BasePermission):
    message = "Only students can perform this action."

    def has_permission(self, request, view):
        return bool(
            request.user and request.user.is_authenticated
            and request.user.role == 'student'
        )


class IsQuizOwnerOrAdmin(BasePermission):
    """
    Quiz object permission:
      - Admin who created it can edit/delete.
      - Students can read if it's published and matches their dept/semester.
      - AI-generated quizzes: only the created_for student can see it.
    """
    def has_object_permission(self, request, view, obj):
        user = request.user

        # Private AI quiz — only the target student
        if obj.is_private:
            return obj.created_for == user

        if user.role == 'admin':
            return True  # any admin can manage (scoped in queryset)

        # Students: published check done in queryset; here allow safe methods
        return request.method in SAFE_METHODS


class IsAttemptOwner(BasePermission):
    """Only the student who owns the attempt can view/submit it."""
    def has_object_permission(self, request, view, obj):
        return obj.student == request.user