from decimal import Decimal

from PIL import Image, UnidentifiedImageError
from rest_framework import serializers

from .models import Booking, VideoInspection
from reviews.models import Review


MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024
ALLOWED_IMAGE_FORMATS = {"JPEG": "image/jpeg", "PNG": "image/png"}


def validate_uploaded_image(uploaded_file):
    if uploaded_file.size > MAX_IMAGE_SIZE_BYTES:
        raise serializers.ValidationError("Image must be 5MB or smaller.")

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


class BookingSerializer(serializers.ModelSerializer):
    customer_name = serializers.CharField(source="customer.full_name", read_only=True)
    customer_email = serializers.EmailField(source="customer.email", read_only=True)
    customer_phone_number = serializers.CharField(source="customer.phone_number", read_only=True)
    provider_name = serializers.CharField(source="provider.full_name", read_only=True)
    category_name = serializers.CharField(source="category.name", read_only=True)
    photo_url = serializers.SerializerMethodField()
    has_review = serializers.SerializerMethodField()
    admin_notes = serializers.CharField(required=False)

    class Meta:
        model = Booking
        fields = (
            "id",
            "customer",
            "customer_name",
            "customer_email",
            "customer_phone_number",
            "provider",
            "provider_name",
            "category",
            "category_name",
            "description",
            "photo",
            "photo_url",
            "status",
            "quoted_price",
            "scheduled_time",
            "live_estimate",
            "admin_notes",
            "has_review",
            "created_at",
            "updated_at",
        )
        read_only_fields = (
            "id",
            "customer",
            "provider",
            "created_at",
            "updated_at",
        )

    def get_photo_url(self, obj):
        if not obj.photo:
            return None
        request = self.context.get("request")
        url = obj.photo.url
        return request.build_absolute_uri(url) if request else url

    def get_has_review(self, obj):
        request = self.context.get("request")
        if not request or not request.user.is_authenticated:
            return False
        return Review.objects.filter(booking=obj, customer=request.user).exists()


class BookingCreateSerializer(serializers.ModelSerializer):
    provider_id = serializers.IntegerField()
    category_id = serializers.IntegerField(required=False, allow_null=True)

    class Meta:
        model = Booking
        fields = (
            "provider_id",
            "category_id",
            "description",
            "scheduled_time",
            "photo",
        )

    def validate_provider_id(self, value):
        from users.models import User

        try:
            return User.objects.get(id=value, role=User.Role.PROVIDER, is_active=True)
        except User.DoesNotExist as exc:
            raise serializers.ValidationError("Selected provider is not available.") from exc

    def validate_category_id(self, value):
        if value in (None, ""):
            return None
        from providers.models import ServiceCategory

        try:
            return ServiceCategory.objects.get(id=value)
        except ServiceCategory.DoesNotExist as exc:
            raise serializers.ValidationError("Invalid service category.") from exc

    def validate_scheduled_time(self, value):
        if not value:
            return None
        from django.utils import timezone

        if value < timezone.now():
            raise serializers.ValidationError("Scheduled time must be in the future.")
        return value

    def validate_photo(self, value):
        if not value:
            return value
        return validate_uploaded_image(value)

    def create(self, validated_data):
        validated_data["provider"] = validated_data.pop("provider_id")
        validated_data["category"] = validated_data.pop("category_id", None)
        validated_data["customer"] = self.context["request"].user
        return super().create(validated_data)


class BookingQuoteSerializer(serializers.Serializer):
    quoted_price = serializers.DecimalField(max_digits=10, decimal_places=2, min_value=Decimal("0"))


class BookingStatusSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=Booking.Status.choices)


class VideoInspectionSerializer(serializers.ModelSerializer):
    class Meta:
        model = VideoInspection
        fields = ("id", "booking", "room_id", "status", "started_at", "ended_at", "created_at", "updated_at")
        read_only_fields = ("id", "booking", "room_id", "created_at", "updated_at")


class LiveEstimateSerializer(serializers.Serializer):
    estimate = serializers.DictField(required=True)
