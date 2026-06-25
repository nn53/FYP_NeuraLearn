from django.db import models
from django.conf import settings


class Video(models.Model):
    title = models.CharField(max_length=255)
    description = models.TextField(blank=True)
    youtube_url = models.URLField(blank=True, null=True)
    video_file = models.FileField(upload_to='videos/', blank=True, null=True)
    subject = models.CharField(max_length=100)
    topic = models.CharField(max_length=100)
    uploaded_by = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.SET_NULL,
        null=True,
        related_name='uploaded_videos'
    )
    is_active = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return self.title


class VideoRecommendation(models.Model):
    student        = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='video_recommendations',
        null=True
    )
    video          = models.ForeignKey(
        Video,
        on_delete=models.CASCADE,
        related_name='recommendations',
        null=True,
        blank=True
    )
    # For YouTube recommendations (no Video model entry needed)
    youtube_video_id = models.CharField(max_length=50, blank=True)
    title            = models.CharField(max_length=255, blank=True)
    description      = models.TextField(blank=True)
    thumbnail_url    = models.URLField(blank=True)
    channel_name     = models.CharField(max_length=255, blank=True)
    reason           = models.TextField(default='')
    source           = models.CharField(
        max_length=10,
        choices=[('ai', 'AI'), ('youtube', 'YouTube')],
        default='ai'
    )
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ['-created_at']

    def __str__(self):
        return f"{self.student} → {self.title or self.video}"