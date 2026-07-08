from django.contrib import admin

from .models import ProviderProfile, ServiceCategory


@admin.register(ServiceCategory)
class ServiceCategoryAdmin(admin.ModelAdmin):
    list_display = ("name", "slug")
    prepopulated_fields = {"slug": ("name",)}
    search_fields = ("name", "slug")


@admin.register(ProviderProfile)
class ProviderProfileAdmin(admin.ModelAdmin):
    list_display = (
        "user",
        "service_area",
        "experience_years",
        "hourly_rate",
        "avg_rating",
        "is_verified_pro",
    )
    list_filter = ("is_verified_pro", "categories")
    search_fields = ("user__email", "user__full_name", "service_area")
    filter_horizontal = ("categories",)
