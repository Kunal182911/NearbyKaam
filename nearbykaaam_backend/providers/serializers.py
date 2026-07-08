from decimal import Decimal

from PIL import Image, UnidentifiedImageError
from rest_framework import serializers
from django.utils.text import slugify

from .models import ProviderProfile, ServiceCategory


MAX_IMAGE_SIZE_BYTES = 2 * 1024 * 1024
ALLOWED_IMAGE_FORMATS = {"JPEG": "image/jpeg", "PNG": "image/png"}


def build_absolute_file_url(request, file_field):
    if not file_field:
        return ""
    url = file_field.url
    return request.build_absolute_uri(url) if request else url


def validate_uploaded_image(uploaded_file):
    if uploaded_file.size > MAX_IMAGE_SIZE_BYTES:
        raise serializers.ValidationError("Image must be 2MB or smaller.")

    start_position = uploaded_file.tell()
    try:
        image = Image.open(uploaded_file)
        image.verify()
    except (UnidentifiedImageError, OSError) as exc:
        raise serializers.ValidationError("Upload must be a valid JPEG or PNG image.") from exc
    finally:
        uploaded_file.seek(start_position)

    mime_type = ALLOWED_IMAGE_FORMATS.get(image.format)
    if mime_type is None:
        raise serializers.ValidationError("Only JPEG and PNG images are allowed.")

    content_type = getattr(uploaded_file, "content_type", "")
    if content_type and content_type != mime_type:
        raise serializers.ValidationError(
            f"File content does not match the declared MIME type {content_type}."
        )

    return uploaded_file


class ServiceCategorySerializer(serializers.ModelSerializer):
    icon_url = serializers.SerializerMethodField()

    class Meta:
        model = ServiceCategory
        fields = ("id", "name", "slug", "icon_url")

    def get_icon_url(self, obj):
        return build_absolute_file_url(self.context.get("request"), obj.icon)


class PublicProviderSerializer(serializers.ModelSerializer):
    full_name = serializers.CharField(source="user.full_name", read_only=True)
    user_id = serializers.IntegerField(source="user.id", read_only=True)
    categories = ServiceCategorySerializer(many=True, read_only=True)
    profile_photo_url = serializers.SerializerMethodField()

    class Meta:
        model = ProviderProfile
        fields = (
            "id",
            "user_id",
            "full_name",
            "categories",
            "experience_years",
            "hourly_rate",
            "bio",
            "service_area",
            "avg_rating",
            "profile_photo_url",
            "is_verified_pro",
        )

    def get_profile_photo_url(self, obj):
        return build_absolute_file_url(
            self.context.get("request"),
            obj.profile_photo,
        )


class ProviderProfileUpdateSerializer(serializers.ModelSerializer):
    # Represent categories as nested objects for read responses
    categories = ServiceCategorySerializer(many=True, read_only=True)
    # Accept category ids on write via a separate write-only field mapped to `categories`
    categories_ids = serializers.PrimaryKeyRelatedField(
        queryset=ServiceCategory.objects.all(),
        many=True,
        write_only=True,
        source="categories",
        required=False,
    )
    custom_category = serializers.CharField(write_only=True, required=False)
    profile_photo_url = serializers.SerializerMethodField(read_only=True)

    class Meta:
        model = ProviderProfile
        fields = (
            "id",
            "categories",
            "categories_ids",
            "custom_category",
            "experience_years",
            "hourly_rate",
            "bio",
            "service_area",
            "avg_rating",
            "profile_photo",
            "profile_photo_url",
            "is_verified_pro",
        )
        read_only_fields = ("id", "avg_rating", "is_verified_pro", "profile_photo_url")

    def validate_experience_years(self, value):
        if value > 80:
            raise serializers.ValidationError("Experience years must be realistic.")
        return value

    def validate_hourly_rate(self, value):
        if value < Decimal("0"):
            raise serializers.ValidationError("Hourly rate cannot be negative.")
        return value

    def validate_profile_photo(self, value):
        return validate_uploaded_image(value)

    def get_profile_photo_url(self, obj):
        return build_absolute_file_url(
            self.context.get("request"),
            obj.profile_photo,
        )

    def update(self, instance, validated_data):
        custom = validated_data.pop("custom_category", "").strip()
        # Extract categories list if present (comes from `categories_ids` write-only field)
        categories = validated_data.pop("categories", None)

        # Update simple fields
        for attr, value in validated_data.items():
            setattr(instance, attr, value)
        instance.save()

        # If explicit categories were provided via validated_data, set them (overwrites existing)
        if categories is not None:
            instance.categories.set(categories)
        else:
            # If not provided in validated_data, check raw input (useful for FormData key 'categories')
            raw = self.initial_data
            raw_categories = None
            try:
                # For QueryDict-like objects
                raw_categories = raw.getlist("categories")
            except Exception:
                val = raw.get("categories")
                if val is not None:
                    raw_categories = [val]

            if raw_categories:
                # Filter existing category ids and set
                try:
                    ids = [int(x) for x in raw_categories if str(x).strip()]
                    cats = ServiceCategory.objects.filter(id__in=ids)
                    instance.categories.set(cats)
                except Exception:
                    # Ignore parsing errors and leave categories unchanged
                    pass

        # If a custom category was provided, create or get it and add to profile
        if custom:
            cat, _ = ServiceCategory.objects.get_or_create(
                name=custom,
                defaults={"slug": slugify(custom)},
            )
            instance.categories.add(cat)

        return instance
