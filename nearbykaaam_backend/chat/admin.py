from django.contrib import admin

from .models import Message


@admin.register(Message)
class MessageAdmin(admin.ModelAdmin):
    list_display = ("id", "booking", "sender", "content_preview", "created_at")
    list_filter = ("created_at",)
    search_fields = ("booking__id", "sender__email", "content")

    def content_preview(self, obj):
        return obj.content[:80]

    content_preview.short_description = "Content"
