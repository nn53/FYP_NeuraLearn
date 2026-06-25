from django.db import models
from django.conf import settings
from django.core.validators import MinValueValidator, MaxValueValidator


class Review(models.Model):
    CATEGORY_CHOICES = [
        ('platform',  'Platform Experience'),
        ('content',   'Study Content'),
        ('ai',        'AI Features'),
        ('quizzes',   'Quizzes'),
        ('interface', 'User Interface'),
        ('other',     'Other'),
    ]

    student     = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='reviews'
    )
    rating      = models.PositiveSmallIntegerField(
        validators=[MinValueValidator(1), MaxValueValidator(5)]
    )
    category    = models.CharField(
        max_length=20, choices=CATEGORY_CHOICES, default='platform'
    )
    feedback    = models.TextField()
    is_approved = models.BooleanField(default=False)
    is_flagged  = models.BooleanField(default=False)   # admin can flag for review

    # Audit
    created_at  = models.DateTimeField(auto_now_add=True)
    created_by  = models.CharField(max_length=150, blank=True)
    updated_at  = models.DateTimeField(auto_now=True)
    updated_by  = models.CharField(max_length=150, blank=True)

    class Meta:
        ordering = ['-created_at']
        # One review per student — they can update it later
        unique_together = ('student', 'category')
        indexes = [
            models.Index(fields=['is_approved', 'created_at']),
            models.Index(fields=['rating']),
        ]

    def __str__(self):
        return f"Review #{self.pk} — {self.rating}★ [{self.category}]"