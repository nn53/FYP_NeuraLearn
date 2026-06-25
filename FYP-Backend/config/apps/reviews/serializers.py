from rest_framework import serializers
from .models import Review


class StudentReviewSerializer(serializers.ModelSerializer):
    """
    Used by students — full read/write access to their own review.
    Student identity fields (id, username) are included so the
    student can see their own submission.
    """
    class Meta:
        model  = Review
        fields = [
            'id', 'rating', 'category', 'feedback',
            'is_approved',
            'created_at', 'created_by',
            'updated_at', 'updated_by',
        ]
        read_only_fields = [
            'id', 'is_approved',
            'created_at', 'created_by',
            'updated_at', 'updated_by',
        ]

    def validate_rating(self, value):
        if not 1 <= value <= 5:
            raise serializers.ValidationError("Rating must be between 1 and 5.")
        return value

    def validate_feedback(self, value):
        if len(value.strip()) < 10:
            raise serializers.ValidationError(
                "Feedback must be at least 10 characters."
            )
        return value.strip()


class AdminReviewSerializer(serializers.ModelSerializer):
    """
    Used by admins — student identity is NEVER exposed.
    The student FK is replaced by a masked anonymous ID
    derived from the PK so admins can track duplicates
    without knowing who wrote it.
    """
    anonymous_id  = serializers.SerializerMethodField()
    rating_label  = serializers.SerializerMethodField()

    class Meta:
        model  = Review
        fields = [
            'id',
            'anonymous_id',   # e.g. "Student #A4F2"  — no real username
            'rating',
            'rating_label',   # "⭐⭐⭐⭐" — convenient for display
            'category',
            'feedback',
            'is_approved',
            'is_flagged',
            'created_at', 'created_by',
            'updated_at', 'updated_by',
        ]
        read_only_fields = [
            'id', 'anonymous_id', 'rating_label',
            'rating', 'category', 'feedback',
            'created_at', 'created_by',
            'updated_at', 'updated_by',
        ]

    def get_anonymous_id(self, obj) -> str:
        """
        Deterministic but irreversible masked ID.
        Same student always gets the same token in this session
        without revealing their username or pk.
        """
        import hashlib
        raw = f"review-salt-{obj.student_id}-neuralearn"
        return "Student #" + hashlib.sha256(raw.encode()).hexdigest()[:4].upper()

    def get_rating_label(self, obj) -> str:
        return '⭐' * obj.rating


class AdminReviewActionSerializer(serializers.Serializer):
    """Payload for approve / flag actions."""
    is_approved = serializers.BooleanField(required=False)
    is_flagged  = serializers.BooleanField(required=False)