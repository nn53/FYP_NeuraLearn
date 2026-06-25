# apps/pastpapers/models.py
from django.db import models
from django.contrib.auth import get_user_model

User = get_user_model()


class PastPaper(models.Model):
    EXAM_TYPE_CHOICES = [
        ("Final",   "Final"),
        ("Midterm", "Midterm"),
        ("Quiz",    "Quiz"),
    ]
    SEMESTER_CHOICES = [(i, f"Semester {i}") for i in range(1, 9)]

    title       = models.CharField(max_length=255)
    subject     = models.CharField(max_length=255)
    department  = models.CharField(max_length=255)
    semester    = models.PositiveSmallIntegerField(choices=SEMESTER_CHOICES)
    year        = models.PositiveIntegerField()
    exam_type   = models.CharField(max_length=10, choices=EXAM_TYPE_CHOICES, default="Final")
    pages       = models.PositiveIntegerField(default=0)

    # Cloudinary
    file_url    = models.URLField(max_length=1024)
    cloudinary_id = models.CharField(max_length=512)

    uploaded_by = models.ForeignKey(
        User, on_delete=models.SET_NULL, null=True,
        related_name="uploaded_pastpapers",
    )
    created_at  = models.DateTimeField(auto_now_add=True)
    updated_at  = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-year", "-created_at"]

    def __str__(self):
        return f"{self.subject} — {self.exam_type} Sem {self.semester} ({self.year})"