from django.db import models
from django.conf import settings


class ChatSession(models.Model):
    ROLE_CHOICES = [
        ('student', 'Student'),
        ('admin',   'Admin'),
    ]

    SESSION_TYPE_CHOICES = [
        # Student types
        ('general',    'General Query'),
        ('pdf',        'PDF Question'),
        ('summary',    'Summary Generation'),
        ('quiz',       'Quiz Generation'),
        ('flashcard',  'Flashcard Generation'),
        # Admin types
        ('analytics',  'Platform Analytics'),
        ('performance','Student Performance'),
        ('report',     'Report Generation'),
        ('weak_topics','Weak Topics Analysis'),
        ('feedback',   'Feedback Summary'),
        ('data_upload','Data Upload Query'),
    ]

    user         = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name='chat_sessions'
    )
    role         = models.CharField(max_length=10, choices=ROLE_CHOICES, default='student')
    session_type = models.CharField(
        max_length=20, choices=SESSION_TYPE_CHOICES, default='general'
    )
    title        = models.CharField(max_length=255, blank=True)
    is_active    = models.BooleanField(default=True)

    # For admin file uploads (CSV, TXT, JSON data)
    uploaded_file      = models.FileField(
        upload_to='chatbot_uploads/', null=True, blank=True
    )
    uploaded_file_name = models.CharField(max_length=255, blank=True)

    # PDF storage — Cloudinary URL + Pinecone index flag
    pdf_cloudinary_url = models.URLField(blank=True)
    pdf_indexed        = models.BooleanField(default=False)

    # Audit
    created_at  = models.DateTimeField(auto_now_add=True)
    created_by  = models.CharField(max_length=150, blank=True)
    updated_at  = models.DateTimeField(auto_now=True)
    updated_by  = models.CharField(max_length=150, blank=True)

    class Meta:
        ordering = ['-updated_at']
        indexes  = [
            models.Index(fields=['user', 'role', 'updated_at']),
            models.Index(fields=['user', 'session_type']),
        ]

    def __str__(self):
        return f"[{self.role.upper()}] {self.user.username} — {self.title or 'Untitled'}"


class ChatMessage(models.Model):
    ROLE_CHOICES = [
        ('user',      'User'),
        ('assistant', 'Assistant'),
    ]

    session         = models.ForeignKey(
        ChatSession,
        on_delete=models.CASCADE,
        related_name='messages'
    )
    role            = models.CharField(max_length=10, choices=ROLE_CHOICES)
    content         = models.TextField()
    # For structured outputs (quiz JSON, flashcard JSON, etc.)
    structured_data = models.JSONField(null=True, blank=True)
    input_tokens    = models.PositiveIntegerField(default=0)
    output_tokens   = models.PositiveIntegerField(default=0)

    # Audit
    created_at  = models.DateTimeField(auto_now_add=True)
    created_by  = models.CharField(max_length=150, blank=True)
    updated_at  = models.DateTimeField(auto_now=True)
    updated_by  = models.CharField(max_length=150, blank=True)

    class Meta:
        ordering = ['created_at']
        indexes  = [
            models.Index(fields=['session', 'created_at']),
        ]

    def __str__(self):
        return f"[{self.role}] {self.content[:60]}"