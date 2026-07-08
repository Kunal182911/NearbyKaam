from django.contrib import admin

from .models import Booking


@admin.register(Booking)
class BookingAdmin(admin.ModelAdmin):
    list_display = (
        "id",
        "customer",
        "provider",
        "category",
        "status",
        "quoted_price",
        "scheduled_time",
        "created_at",
    )
    list_filter = ("status", "created_at", "scheduled_time", "category")
    search_fields = (
        "customer__email",
        "provider__email",
        "description",
    )
    readonly_fields = ("created_at", "updated_at")
    fieldsets = (
        (None, {"fields": ("customer", "provider", "category", "status")}),
        ("Details", {"fields": ("description", "photo", "quoted_price", "scheduled_time", "live_estimate")}),
        ("Dispute resolution", {"fields": ("admin_notes",)}),
        ("Dates", {"fields": ("created_at", "updated_at")}),
    )

    def dispute_status(self, obj):
        return obj.status == "disputed"

    dispute_status.boolean = True
    dispute_status.short_description = "Disputed"

