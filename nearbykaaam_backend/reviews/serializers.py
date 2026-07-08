from decimal import Decimal

from rest_framework import serializers

from django.db import models

from .models import Review


class ReviewSerializer(serializers.ModelSerializer):
    customer_name = serializers.CharField(source="customer.full_name", read_only=True)

    class Meta:
        model = Review
        fields = ("id", "booking", "customer", "customer_name", "provider", "rating", "comment", "created_at")
        read_only_fields = ("id", "booking", "customer", "provider", "created_at")


class ReviewCreateSerializer(serializers.ModelSerializer):
    class Meta:
        model = Review
        fields = ("rating", "comment")

    def validate_rating(self, value):
        if value < 1 or value > 5:
            raise serializers.ValidationError("Rating must be between 1 and 5.")
        return value

    def validate(self, attrs):
        booking = self.context["booking"]
        user = self.context["request"].user
        if booking.customer != user:
            raise serializers.ValidationError("Only the customer can review this booking.")
        if booking.status != "completed":
            raise serializers.ValidationError("Booking must be completed before review.")
        if Review.objects.filter(booking=booking, customer=user).exists():
            raise serializers.ValidationError("You have already reviewed this booking.")
        return attrs

    def create(self, validated_data):
        booking = self.context["booking"]
        user = self.context["request"].user
        review = Review.objects.create(
            booking=booking,
            customer=user,
            provider=booking.provider,
            **validated_data,
        )
        review.provider.provider_profile.avg_rating = self._recalculate_avg(review.provider)
        review.provider.provider_profile.save(update_fields=["avg_rating"])
        return review

    def _recalculate_avg(self, provider_user):
        reviews = Review.objects.filter(provider=provider_user)
        if not reviews.exists():
            return 0
        avg = reviews.aggregate(models.Avg("rating"))["rating__avg"]
        return Decimal(avg).quantize(Decimal("0.01"))
