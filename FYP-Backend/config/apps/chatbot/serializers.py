from rest_framework import serializers
from .models import ChatSession, ChatMessage


class ChatMessageSerializer(serializers.ModelSerializer):
    class Meta:
        model  = ChatMessage
        fields = [
            'id', 'role', 'content', 'structured_data',
            'input_tokens', 'output_tokens',
            'created_at', 'created_by',
            'updated_at', 'updated_by',
        ]
        read_only_fields = fields


class ChatSessionSerializer(serializers.ModelSerializer):
    message_count = serializers.SerializerMethodField()
    last_message  = serializers.SerializerMethodField()

    class Meta:
        model  = ChatSession
        fields = [
            'id', 'role', 'session_type', 'title', 'is_active',
            'uploaded_file_name', 'message_count', 'last_message',
            'created_at', 'created_by',
            'updated_at', 'updated_by',
        ]
        read_only_fields = fields

    def get_message_count(self, obj) -> int:
        return obj.messages.count()

    def get_last_message(self, obj) -> str | None:
        msg = obj.messages.filter(role='assistant').last()
        return msg.content[:120] if msg else None


class ChatSessionDetailSerializer(ChatSessionSerializer):
    messages = ChatMessageSerializer(many=True, read_only=True)

    class Meta(ChatSessionSerializer.Meta):
        fields = ChatSessionSerializer.Meta.fields + ['messages']


class StudentSendMessageSerializer(serializers.Serializer):
    message      = serializers.CharField(max_length=4000)
    session_id   = serializers.IntegerField(required=False, allow_null=True)
    session_type = serializers.ChoiceField(
        choices=['general', 'pdf', 'summary', 'quiz', 'flashcard'],
        default='general',
    )
    pdf_id = serializers.IntegerField(required=False, allow_null=True)


class AdminSendMessageSerializer(serializers.Serializer):
    message      = serializers.CharField(max_length=8000)
    session_id   = serializers.IntegerField(required=False, allow_null=True)
    session_type = serializers.ChoiceField(
        choices=['analytics', 'performance', 'report', 'weak_topics', 'feedback', 'data_upload'],
        default='analytics'
    )


class CreateSessionSerializer(serializers.Serializer):
    title        = serializers.CharField(max_length=255, required=False, allow_blank=True)
    session_type = serializers.CharField(max_length=20, required=False, default='general')