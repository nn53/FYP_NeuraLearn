from rest_framework.permissions import BasePermission


class IsStudentRole(BasePermission):
    """
    Allow access only to authenticated users whose role == 'student'.
    """
    message = 'Only students can access this resource.'

    def has_permission(self, request, view):
        return (
            request.user
            and request.user.is_authenticated
            and getattr(request.user, 'role', None) == 'student'
        )


class IsOwnerOfSummary(BasePermission):
    """
    Object-level permission: the requesting student must own the Summary.
    """
    message = 'You do not have permission to access this summary.'

    def has_object_permission(self, request, view, obj):
        return obj.student_id == request.user.pk