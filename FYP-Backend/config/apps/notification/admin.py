# notifications/admin.py
from django.contrib import admin

from .models import Notification


@admin.register(Notification)
class NotificationAdmin(admin.ModelAdmin):
    list_display  = (
        "id", "title", "department", "semester",
        "created_by", "created_at", "updated_at",
    )
    list_filter   = ("department", "semester")
    search_fields = ("title", "message", "department", "created_by__username")
    readonly_fields = ("created_at", "created_by", "updated_at", "updated_by")
    fieldsets = (
        ("Content", {
            "fields": ("title", "message"),
        }),
        ("Target", {
            "fields": ("department", "semester"),
        }),
        ("Audit", {
            "fields": ("created_at", "created_by", "updated_at", "updated_by"),
        }),
    )