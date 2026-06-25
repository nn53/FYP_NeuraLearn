# chat/admin.py
from django.contrib import admin
from .models import AdminDepartment, Chat, Message

# Register your models here.
@admin.register(AdminDepartment)
class AdminDepartmentAdmin(admin.ModelAdmin):
    list_display  = ("admin", "department", "created_at")
    list_filter   = ("department",)
    search_fields = ("admin__username", "department")
    raw_id_fields = ("admin",)


class MessageInline(admin.TabularInline):
    model           = Message
    extra           = 0
    readonly_fields = ("sender", "content", "attachment", "original_filename",
                       "is_read", "timestamp", "created_at", "updated_at")
    fields          = ("sender", "content", "attachment", "original_filename",
                       "is_read", "timestamp")
    can_delete      = False


@admin.register(Chat)
class ChatAdmin(admin.ModelAdmin):
    list_display   = ("pk", "student", "admin", "department", "semester",
                      "is_closed", "created_at", "updated_at")
    list_filter    = ("is_closed", "department", "semester")
    search_fields  = ("student__username", "admin__username", "department")
    raw_id_fields  = ("student", "admin")
    readonly_fields = ("created_at", "created_by", "updated_at", "updated_by")
    inlines        = [MessageInline]


@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display   = ("pk", "chat", "sender", "is_read", "timestamp")
    list_filter    = ("is_read",)
    search_fields  = ("sender__username", "content")
    raw_id_fields  = ("chat", "sender")
    readonly_fields = ("timestamp", "created_at", "created_by", "updated_at", "updated_by")