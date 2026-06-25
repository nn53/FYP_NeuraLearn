from rest_framework import serializers
from .models import ActivityLog, StudySession, PerformanceSnapshot
 
 
class ActivityLogSerializer(serializers.ModelSerializer):
    class Meta:
        model  = ActivityLog
        fields = [
            'id', 'activity_type', 'content_id', 'content_title',
            'duration_secs', 'metadata', 'created_at',
        ]
        read_only_fields = ['id', 'created_at']
 
 
class StudySessionSerializer(serializers.ModelSerializer):
    duration_mins = serializers.FloatField(read_only=True)
 
    class Meta:
        model  = StudySession
        fields = [
            'id', 'started_at', 'ended_at',
            'duration_secs', 'duration_mins', 'is_active',
        ]
        read_only_fields = fields
 
 
class PerformanceSnapshotSerializer(serializers.ModelSerializer):
    study_time_mins = serializers.FloatField(read_only=True)
 
    class Meta:
        model  = PerformanceSnapshot
        fields = [
            'id', 'date', 'study_time_secs', 'study_time_mins',
            'pdfs_viewed', 'videos_watched', 'summaries_read',
            'flashcards_done', 'quizzes_taken',
            'avg_quiz_score', 'flashcard_accuracy',
            'created_at', 'updated_at',
        ]
        read_only_fields = fields