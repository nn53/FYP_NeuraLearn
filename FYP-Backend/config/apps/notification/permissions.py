# notifications/permissions.py
from rest_framework.permissions import BasePermission, SAFE_METHODS


def _get_admin_department(user) -> str | None:
    """
    Return the admin's department string.
    Tries AdminProfile.department first, then falls back to
    AdminDepartment (chat app) or user.department attribute.
    """
    # 1. AdminProfile (apps.admins)
    try:
        return user.admin_profile.department
    except Exception:
        pass

    # 2. Flat attribute on the custom user model
    dept = getattr(user, "department", None)
    if dept:
        return dept

    # 3. AdminDepartment FK (chat app) – use the first one
    try:
        ad = user.admin_departments.first()
        if ad:
            return ad.department
    except Exception:
        pass

    return None


def _get_student_dept_sem(user):
    """Return (department, semester) from the student's profile."""
    try:
        p = user.student_profile
        return p.department, p.semester
    except Exception:
        pass
    dept = getattr(user, "department", None)
    sem  = getattr(user, "semester",   None)
    if dept and sem:
        return dept, sem
    return None, None


# ─── Role guards ─────────────────────────────────────────────────────────────

class IsAdminRole(BasePermission):
    message = "Only admins can perform this action."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and getattr(request.user, "role", None) == "admin"
        )


class IsStudentRole(BasePermission):
    message = "Only students can perform this action."

    def has_permission(self, request, view):
        return bool(
            request.user
            and request.user.is_authenticated
            and getattr(request.user, "role", None) == "student"
        )


# ─── Object-level guards ─────────────────────────────────────────────────────

class IsNotificationOwner(BasePermission):
    """
    Admin object-level: only the admin who created the notification
    (same department) can update or delete it.
    Safe methods are allowed for any admin in the same department.
    """
    message = "You do not have permission to modify this notification."

    def has_object_permission(self, request, view, obj):
        user = request.user

        if user.role == "student":
            # Students may only read; queryset already filters dept+sem
            return request.method in SAFE_METHODS

        # Admin write path: must be the creator
        if request.method not in SAFE_METHODS:
            return obj.created_by_id == user.pk

        # Admin read path: department must match
        admin_dept = _get_admin_department(user)
        if not admin_dept:
            return False
        return obj.department.lower() == admin_dept.lower()


class CanViewNotification(BasePermission):
    """
    Students: department AND semester must match their profile.
    Admins:   department must match their own.
    """
    message = "This notification is not available to you."

    def has_object_permission(self, request, view, obj):
        user = request.user

        if getattr(user, "role", None) == "student":
            dept, sem = _get_student_dept_sem(user)
            if not dept or not sem:
                return False
            return (
                obj.department.lower() == dept.lower()
                and obj.semester == int(sem)
            )

        # Admin
        admin_dept = _get_admin_department(user)
        if not admin_dept:
            return False
        return obj.department.lower() == admin_dept.lower()