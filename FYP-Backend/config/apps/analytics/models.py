from django.db import models
from django.conf import settings
from django.utils import timezone
 
 
class ActivityLog(models.Model):
    """
    Raw event log. One row every time a student touches content.
    All dashboard stats are computed from this table.
    """
    ACTIVITY_TYPES = [
        ('pdf_view',         'PDF Viewed'),
        ('video_watch',      'Video Watched'),
        ('summary_view',     'Summary Viewed'),
        ('flashcard_review', 'Flashcard Reviewed'),
        ('quiz_attempt',     'Quiz Attempted'),
        ('chat_message',     'Chatbot Message'),
        ('content_save',     'Content Saved'),
    ]
 
    user          = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='activity_logs'
    )
    activity_type = models.CharField(max_length=30, choices=ACTIVITY_TYPES)
    content_id    = models.PositiveIntegerField(null=True, blank=True)
    content_title = models.CharField(max_length=255, blank=True)
    duration_secs = models.PositiveIntegerField(default=0)
    metadata      = models.JSONField(default=dict, blank=True)
 
    # Audit
    created_at = models.DateTimeField(auto_now_add=True)
    created_by = models.CharField(max_length=150, blank=True)
    updated_at = models.DateTimeField(auto_now=True)
    updated_by = models.CharField(max_length=150, blank=True)
 
    class Meta:
        ordering = ['-created_at']
        indexes  = [
            models.Index(fields=['user', 'created_at']),
            models.Index(fields=['user', 'activity_type']),
        ]
 
    def save(self, *args, **kwargs):
        if not self.created_by:
            self.created_by = self.user.username
        self.updated_by = self.user.username
        super().save(*args, **kwargs)
 
    def __str__(self):
        return f"{self.user.username} — {self.activity_type}"
 
 
class StudySession(models.Model):
    """
    A continuous block of study time tracked via heartbeat.
    Frontend calls /sessions/heartbeat/ every 30s while active.
    Sessions without a heartbeat for > 5 min are auto-closed.
    """
    user       = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='study_sessions'
    )
    started_at    = models.DateTimeField(auto_now_add=True)
    ended_at      = models.DateTimeField(null=True, blank=True)
    last_heartbeat= models.DateTimeField(auto_now_add=True)
    duration_secs = models.PositiveIntegerField(default=0)
    is_active     = models.BooleanField(default=True)
 
    # Audit
    created_at = models.DateTimeField(auto_now_add=True)
    created_by = models.CharField(max_length=150, blank=True)
    updated_at = models.DateTimeField(auto_now=True)
    updated_by = models.CharField(max_length=150, blank=True)
 
    class Meta:
        ordering = ['-started_at']
 
    def save(self, *args, **kwargs):
        if not self.created_by and self.user_id:
            self.created_by = self.user.username
        if self.user_id:
            self.updated_by = self.user.username
        super().save(*args, **kwargs)
 
    @property
    def duration_mins(self):
        return round(self.duration_secs / 60, 1)
 
    def __str__(self):
        return f"{self.user.username} session — {self.started_at:%Y-%m-%d %H:%M}"
 
 
class PerformanceSnapshot(models.Model):
    """
    Daily rolled-up summary per student.
    Auto-created when a session ends. Loaded instantly by the dashboard.
    """
    user               = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='snapshots'
    )
    date               = models.DateField()
    study_time_secs    = models.PositiveIntegerField(default=0)
    pdfs_viewed        = models.PositiveIntegerField(default=0)
    videos_watched     = models.PositiveIntegerField(default=0)
    summaries_read     = models.PositiveIntegerField(default=0)
    flashcards_done    = models.PositiveIntegerField(default=0)
    quizzes_taken      = models.PositiveIntegerField(default=0)
    avg_quiz_score     = models.FloatField(default=0.0)
    flashcard_accuracy = models.FloatField(default=0.0)
 
    # Audit
    created_at = models.DateTimeField(auto_now_add=True)
    created_by = models.CharField(max_length=150, blank=True)
    updated_at = models.DateTimeField(auto_now=True)
    updated_by = models.CharField(max_length=150, blank=True)
 
    class Meta:
        unique_together = ('user', 'date')
        ordering        = ['-date']
 
    @property
    def study_time_mins(self):
        return round(self.study_time_secs / 60, 1)
 
    def __str__(self):
        return f"{self.user.username} snapshot {self.date}"