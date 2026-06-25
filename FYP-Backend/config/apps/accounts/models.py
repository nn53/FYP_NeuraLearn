from django.contrib.auth.models import AbstractUser
from django.db import models


class User(AbstractUser):
    email = models.EmailField(unique=True)
    role = models.CharField(
        max_length=20,
        choices=[
            ('student', 'Student'),
            ('admin',   'Admin'),
        ],
        default='student'
    )

    # ── Audit fields ──────────────────────────────────────────────
    created_at = models.DateTimeField(auto_now_add=True, null=True)
    updated_at = models.DateTimeField(auto_now=True,     null=True)
    created_by = models.ForeignKey(
        'self',
        null=True, blank=True,
        on_delete=models.SET_NULL,
        related_name='created_users',
    )
    updated_by = models.ForeignKey(
        'self',
        null=True, blank=True,
        on_delete=models.SET_NULL,
        related_name='updated_users',
    )

    def __str__(self):
        return self.email


# ── NEW: Student Whitelist ─────────────────────────────────────────────────────
class StudentWhitelist(models.Model):
    """
    Admin pre-registers a student Gmail + metadata here.
    RegisterSerializer checks this table before allowing any student signup.
    Only whitelisted + active emails can create a student account.
    """

    SEMESTER_CHOICES = [
        (1, 'Semester 1'), (2, 'Semester 2'), (3, 'Semester 3'),
        (4, 'Semester 4'), (5, 'Semester 5'), (6, 'Semester 6'),
        (7, 'Semester 7'), (8, 'Semester 8'),
    ]

    email         = models.EmailField(unique=True, db_index=True)
    semester      = models.PositiveSmallIntegerField(choices=SEMESTER_CHOICES)
    department    = models.CharField(max_length=100)
    full_name     = models.CharField(max_length=150, blank=True)
    notes         = models.TextField(blank=True)           # admin-only internal notes

    # ── Status ────────────────────────────────────────────────────
    is_registered = models.BooleanField(default=False)     # flips True after student signs up
    is_active     = models.BooleanField(default=True)      # False = admin revoked access
    registered_at = models.DateTimeField(null=True, blank=True)

    # ── Audit ─────────────────────────────────────────────────────
    added_by   = models.ForeignKey(
        User,
        on_delete    = models.SET_NULL,
        null         = True,
        blank        = True,
        related_name = 'whitelisted_students',
    )
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering            = ['-created_at']
        verbose_name        = 'Student Whitelist Entry'
        verbose_name_plural = 'Student Whitelist'

    def __str__(self):
        state = 'registered' if self.is_registered else 'pending'
        return f"{self.email} | Sem {self.semester} | {self.department} [{state}]"