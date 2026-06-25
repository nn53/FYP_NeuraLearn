# chat/models.py
import os
from django.db import models
from django.conf import settings
from django.core.exceptions import ValidationError

User = settings.AUTH_USER_MODEL

# ─── Constants ────────────────────────────────────────────────────────────────

ALLOWED_EXTENSIONS = {
    ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx",
    ".png", ".jpg", ".jpeg", ".gif", ".webp",
    ".txt", ".zip", ".mp4", ".mov",
}
MAX_ATTACHMENT_MB = 20


# ─── Validators ───────────────────────────────────────────────────────────────

def validate_attachment(file):
    ext = os.path.splitext(file.name)[1].lower()
    if ext not in ALLOWED_EXTENSIONS:
        raise ValidationError(
            f"'{ext}' is not allowed. "
            f"Allowed types: {', '.join(sorted(ALLOWED_EXTENSIONS))}"
        )
    if file.size > MAX_ATTACHMENT_MB * 1024 * 1024:
        raise ValidationError(f"File must be under {MAX_ATTACHMENT_MB} MB.")


# ─── AdminDepartment ──────────────────────────────────────────────────────────

class AdminDepartment(models.Model):
    """
    Maps an admin user to one or more departments they manage.
    Only admins in the matching department can see a student's chat.
    """
    admin = models.ForeignKey(
        User,
        on_delete=models.CASCADE,
        related_name="admin_departments",
        limit_choices_to={"role": "admin"},
    )
    department = models.CharField(max_length=150)

    created_at = models.DateTimeField(auto_now_add=True)
    created_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True,
        related_name="admin_dept_created",
    )
    updated_at = models.DateTimeField(auto_now=True)
    updated_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True,
        related_name="admin_dept_updated",
    )

    class Meta:
        unique_together = ("admin", "department")
        ordering = ["department"]

    def __str__(self):
        return f"{self.admin.username} → {self.department}"


# ─── Chat ─────────────────────────────────────────────────────────────────────

class Chat(models.Model):
    """
    One conversation thread between ONE student and ONE admin.

    Routing rules enforced at view layer:
      • admin is chosen automatically from AdminDepartment matching
        the student's department
      • Other students CANNOT see this chat
      • Other admins from a DIFFERENT department CANNOT see this chat
    """
    student    = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name="student_chats",
    )
    admin      = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name="admin_chats",
    )
    department = models.CharField(max_length=150)
    semester   = models.PositiveSmallIntegerField()
    is_closed  = models.BooleanField(default=False)

    # Audit
    created_at = models.DateTimeField(auto_now_add=True)
    created_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True,
        related_name="chats_created",
    )
    updated_at = models.DateTimeField(auto_now=True)
    updated_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True,
        related_name="chats_updated",
    )

    class Meta:
        unique_together = ("student", "department", "semester")
        ordering = ["-updated_at"]

    def __str__(self):
        return (
            f"Chat #{self.pk}: {self.student.username} ↔ {self.admin.username} "
            f"[{self.department} | Sem {self.semester}]"
        )


# ─── Message ──────────────────────────────────────────────────────────────────

def attachment_upload_path(instance, filename):
    return f"chat/{instance.chat_id}/attachments/{filename}"


class Message(models.Model):
    chat   = models.ForeignKey(
        Chat, on_delete=models.CASCADE, related_name="messages",
    )
    sender = models.ForeignKey(
        User, on_delete=models.CASCADE, related_name="sent_messages",
    )
    content = models.TextField(blank=True)

    # File / image attachment
    attachment        = models.FileField(
        upload_to=attachment_upload_path,
        validators=[validate_attachment],
        blank=True, null=True,
    )
    original_filename = models.CharField(max_length=255, blank=True)

    is_read   = models.BooleanField(default=False)

    # ── timestamp: immutable send time ────────────────────────────────────────
    # null=True only to survive migration on existing rows; new rows always
    # get the current time via auto_now_add. You can drop null=True after
    # the first migrate if you want strict NOT NULL.
    timestamp = models.DateTimeField(auto_now_add=True, null=True)

    # ── Audit fields ──────────────────────────────────────────────────────────
    # null=True on DateTimeField lets Django backfill existing rows without
    # needing an interactive default.  New rows are always stamped automatically.
    created_at = models.DateTimeField(auto_now_add=True, null=True)
    created_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True,
        related_name="messages_created",
    )
    updated_at = models.DateTimeField(auto_now=True, null=True)
    updated_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True, blank=True,
        related_name="messages_updated",
    )

    class Meta:
        ordering = ["timestamp"]

    def __str__(self):
        return f"Msg #{self.pk} | {self.sender.username} → Chat #{self.chat_id}"

    def clean(self):
        if not self.content.strip() and not self.attachment:
            raise ValidationError(
                "A message must have either text content or an attachment."
            )