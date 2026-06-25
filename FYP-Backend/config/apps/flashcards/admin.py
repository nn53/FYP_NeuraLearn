from django.contrib import admin
from .models import FlashcardDeck, Flashcard


class FlashcardInline(admin.TabularInline):
    model          = Flashcard
    extra          = 0
    readonly_fields = ('order', 'created_at')
    fields         = ('order', 'question', 'answer', 'is_learned', 'created_at')


@admin.register(FlashcardDeck)
class FlashcardDeckAdmin(admin.ModelAdmin):
    list_display   = ('title', 'student', 'topic', 'source', 'card_count', 'created_at')
    list_filter    = ('source',)
    search_fields  = ('title', 'topic', 'student__username')
    readonly_fields = ('created_at', 'updated_at', 'created_by', 'updated_by')
    inlines        = [FlashcardInline]


@admin.register(Flashcard)
class FlashcardAdmin(admin.ModelAdmin):
    list_display  = ('id', 'deck', 'order', 'question', 'is_learned')
    list_filter   = ('is_learned',)
    search_fields = ('question', 'answer', 'deck__title')
    readonly_fields = ('created_at', 'updated_at')