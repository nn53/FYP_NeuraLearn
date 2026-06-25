# apps/materials/permissions.py

from rest_framework.permissions import BasePermission


class IsAdminRole(BasePermission):
    """Grants access only to users with role == 'admin'."""
    def has_permission(self, request, view):
        return (
            request.user.is_authenticated
            and getattr(request.user, "role", "") == "admin"
        )