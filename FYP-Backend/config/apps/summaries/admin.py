from django.contrib import admin
from .models import AISummary


@admin.register(AISummary)
class AISummaryAdmin(admin.ModelAdmin):
    list_display = [
        "id",
        "title",
        "source_type",
        "generation_status",
        "generated_by",
        "vector_chunk_count",
        "created_at",
    ]
    list_filter  = ["source_type", "generation_status"]
    search_fields = ["title", "topic", "generated_by__username"]
    readonly_fields = ["created_at", "updated_at", "created_by", "updated_by"]