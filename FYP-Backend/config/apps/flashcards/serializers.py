from rest_framework import serializers
from .models import FlashcardDeck, Flashcard


class FlashcardSerializer(serializers.ModelSerializer):
    class Meta:
        model  = Flashcard
        fields = [
            'id', 'question', 'answer', 'order', 'is_learned',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'order', 'created_at', 'updated_at']


class FlashcardDeckListSerializer(serializers.ModelSerializer):
    """
    Lightweight — used by GET /api/flashcards/decks/
    Includes both card_count (actual) and num_cards (originally requested).
    The frontend store uses both fields.
    """
    num_cards = serializers.SerializerMethodField()

    class Meta:
        model  = FlashcardDeck
        fields = [
            'id', 'title', 'topic', 'source',
            'card_count',   # actual saved count
            'num_cards',    # same value — frontend types expect this field too
            'created_at',
        ]

    def get_num_cards(self, obj) -> int:
        # card_count IS the actual saved count; num_cards mirrors it
        return obj.card_count


class FlashcardDeckDetailSerializer(serializers.ModelSerializer):
    """Full deck with all cards — returned by generate + deck detail endpoints."""
    cards     = FlashcardSerializer(many=True, read_only=True)
    num_cards = serializers.SerializerMethodField()

    class Meta:
        model  = FlashcardDeck
        fields = [
            'id', 'title', 'topic', 'source', 'pdf_material',
            'card_count', 'num_cards', 'cards',
            'created_at', 'updated_at',
        ]
        read_only_fields = ['id', 'source', 'created_at', 'updated_at']

    def get_num_cards(self, obj) -> int:
        return obj.card_count


class GenerateFromTopicSerializer(serializers.Serializer):
    topic               = serializers.CharField(max_length=255, min_length=2)
    num_cards           = serializers.IntegerField(min_value=3, max_value=50, default=10)
    title               = serializers.CharField(max_length=255, required=False, allow_blank=True)
    extra_instructions  = serializers.CharField(required=False, allow_blank=True)