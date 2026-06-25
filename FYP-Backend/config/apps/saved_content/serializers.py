from rest_framework import serializers
from .models import SavedContent
from apps.video_recommendations.models import VideoRecommendation


class SavedContentSerializer(serializers.ModelSerializer):
    content_detail = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = SavedContent
        fields = [
            'id', 'user', 'content_type', 'content_id',
            'content_detail', 'saved_at', 'saved_by',
            'created_at', 'created_by', 'updated_at', 'updated_by'
        ]
        read_only_fields = [
            'id', 'user', 'saved_at', 'saved_by',
            'created_at', 'created_by', 'updated_at', 'updated_by'
        ]

    def validate(self, data):
        content_type = data.get('content_type')
        content_id = data.get('content_id')

        if content_type == 'video':
            if not VideoRecommendation.objects.filter(id=content_id).exists():
                raise serializers.ValidationError(
                    {"content_id": f"VideoRecommendation with id {content_id} does not exist."}
                )
        return data

    def get_content_detail(self, obj):
        if obj.content_type == 'video':
            try:
                video = VideoRecommendation.objects.get(id=obj.content_id)
                return {
                    'type': 'video',
                    'id': video.id,
                    'title': video.title,
                    'link': f"https://www.youtube.com/watch?v={video.youtube_video_id}" if video.youtube_video_id else '',
                    'related_topic': video.reason,
                    'thumbnail_url': video.thumbnail_url,
                    'channel_name': video.channel_name,
                }
            except VideoRecommendation.DoesNotExist:
                return None

        return None