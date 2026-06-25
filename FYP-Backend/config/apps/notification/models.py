# notifications/models.py
from django.conf import settings
from django.db import models

User = settings.AUTH_USER_MODEL


class Notification(models.Model):
    """
    A notification sent by an admin to students in a specific
    department + semester combination.

    Visibility rules (enforced at both queryset and object level):
      • Admin   → can only see / edit / delete notifications they created
                  (department is auto-set from their profile, so they can
                   never touch another department's notifications)
      • Student → can only see notifications where
                  department == their profile department AND
                  semester   == their profile semester
    """

    title      = models.CharField(max_length=255)
    message    = models.TextField()
    department = models.CharField(
        max_length=150,
        help_text="Auto-filled from the creating admin's department.",
    )
    semester = models.PositiveSmallIntegerField(
        help_text="Target semester (1-8).",
    )

    # ── Audit ──────────────────────────────────────────────────────────────
    created_at = models.DateTimeField(auto_now_add=True)
    created_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="notifications_created",
    )
    updated_at = models.DateTimeField(auto_now=True)
    updated_by = models.ForeignKey(
        User,
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="notifications_updated",
    )

    class Meta:
        ordering = ["-created_at"]
        verbose_name        = "Notification"
        verbose_name_plural = "Notifications"

    def __str__(self):
        return f"[{self.department} | Sem {self.semester}] {self.title}"