from rest_framework.permissions import BasePermission


class IsStudent(BasePermission):
    message = 'Only students can access student chat.'

    def has_permission(self, request, view):
        return bool(
            request.user and
            request.user.is_authenticated and
            getattr(request.user, 'role', None) == 'student'
        )


class IsAdmin(BasePermission):
    message = 'Only admins can access admin chat.'

    def has_permission(self, request, view):
        return bool(
            request.user and
            request.user.is_authenticated and
            getattr(request.user, 'role', None) == 'admin'
        )