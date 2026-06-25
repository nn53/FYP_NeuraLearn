from rest_framework import serializers
from .models import Video, VideoRecommendation


class VideoSerializer(serializers.ModelSerializer):
    uploaded_by_email = serializers.EmailField(
        source='uploaded_by.email', read_only=True
    )

    class Meta:
        model = Video
        fields = [
            'id', 'title', 'description',
            'youtube_url', 'video_file',
            'subject', 'topic',
            'uploaded_by', 'uploaded_by_email',
            'is_active', 'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'uploaded_by', 'created_at', 'updated_at']


class VideoWriteSerializer(serializers.ModelSerializer):
    class Meta:
        model = Video
        fields = ['title', 'description', 'youtube_url', 'video_file', 'subject', 'topic']

    def validate(self, attrs):
        if not attrs.get('youtube_url') and not attrs.get('video_file'):
            raise serializers.ValidationError(
                "Either a YouTube URL or a video file must be provided."
            )
        return attrs


class VideoRecommendationSerializer(serializers.ModelSerializer):
    """
    Flat serializer matching frontend VideoRecommendation type.
    Handles both admin-video recs and YouTube recs in one shape.
    """
    title         = serializers.SerializerMethodField()
    link          = serializers.SerializerMethodField()
    related_topic = serializers.SerializerMethodField()
    description   = serializers.SerializerMethodField()
    thumbnail_url = serializers.SerializerMethodField()
    channel_name  = serializers.SerializerMethodField()

    class Meta:
        model = VideoRecommendation
        fields = [
            'id', 'title', 'link', 'related_topic',
            'description', 'thumbnail_url', 'channel_name',
            'source', 'reason', 'created_at',
        ]

    def get_title(self, obj):
        if obj.source == 'youtube':
            return obj.title
        return obj.video.title if obj.video else ''

    def get_link(self, obj):
        if obj.source == 'youtube':
            return f"https://www.youtube.com/watch?v={obj.youtube_video_id}"
        if obj.video:
            if obj.video.youtube_url:
                return obj.video.youtube_url
            if obj.video.video_file:
                request = self.context.get('request')
                if request:
                    return request.build_absolute_uri(obj.video.video_file.url)
        return ''

    def get_related_topic(self, obj):
        if obj.source == 'youtube':
            return obj.channel_name
        return obj.video.topic if obj.video else ''

    def get_description(self, obj):
        if obj.source == 'youtube':
            return obj.description
        return obj.video.description if obj.video else ''

    def get_thumbnail_url(self, obj):
        if obj.source == 'youtube':
            return obj.thumbnail_url
        return ''

    def get_channel_name(self, obj):
        return obj.channel_name if obj.source == 'youtube' else ''