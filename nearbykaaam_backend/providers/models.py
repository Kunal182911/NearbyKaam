import uuid
from pathlib import Path

from django.conf import settings
from django.db import models
from django.utils.text import slugify


def _safe_extension(filename):
    return Path(filename).suffix.lower()


def category_icon_upload_path(instance, filename):
    extension = _safe_extension(filename) or ".png"
    return f"category_icons/{instance.slug or slugify(instance.name)}{extension}"


def provider_photo_upload_path(_instance, filename):
    extension = _safe_extension(filename)
    return f"provider_photos/{uuid.uuid4()}{extension}"


class ServiceCategory(models.Model):
    name = models.CharField(max_length=80, unique=True)
    slug = models.SlugField(max_length=100, unique=True)
    icon = models.ImageField(upload_to=category_icon_upload_path, blank=True)

    class Meta:
        ordering = ("name",)
        verbose_name_plural = "service categories"

    def save(self, *args, **kwargs):
        if not self.slug:
            self.slug = slugify(self.name)
        super().save(*args, **kwargs)

    def __str__(self):
        return self.name


class ProviderProfile(models.Model):
    user = models.OneToOneField(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="provider_profile",
    )
    categories = models.ManyToManyField(ServiceCategory, blank=True)
    experience_years = models.PositiveSmallIntegerField(default=0)
    hourly_rate = models.DecimalField(max_digits=8, decimal_places=2, default=0)
    bio = models.TextField(blank=True)
    service_area = models.CharField(max_length=160, blank=True)
    avg_rating = models.DecimalField(max_digits=3, decimal_places=2, default=0)
    profile_photo = models.ImageField(upload_to=provider_photo_upload_path, blank=True)
    is_verified_pro = models.BooleanField(default=False)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ("-avg_rating", "user__full_name")

    def __str__(self):
        return f"{self.user.full_name} provider profile"
