from django.db import models
from django.conf import settings

class SavedContent(models.Model):
    CONTENT_TYPE_CHOICES = [
        ('summary', 'Summary'),
        ('video', 'Video Recommendation'),
    ]

    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='saved_contents'
    )
    content_type = models.CharField(max_length=20, choices=CONTENT_TYPE_CHOICES)
    content_id = models.PositiveIntegerField()  # FK to Summary.id or VideoRecommendation.id
    saved_at = models.DateTimeField(auto_now_add=True)
    saved_by = models.CharField(max_length=150, blank=True)

    # Audit fields
    created_at = models.DateTimeField(auto_now_add=True)
    created_by = models.CharField(max_length=150, blank=True)
    updated_at = models.DateTimeField(auto_now=True)
    updated_by = models.CharField(max_length=150, blank=True)

    class Meta:
        unique_together = ('user', 'content_type', 'content_id')  # prevent duplicates
        ordering = ['-saved_at']

    def __str__(self):
        return f"{self.user.username} saved {self.content_type} #{self.content_id}"