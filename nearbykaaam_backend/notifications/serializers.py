import uuid

from rest_framework import serializers

from .models import Notification


class NotificationSerializer(serializers.ModelSerializer):
    user = serializers.PrimaryKeyRelatedField(read_only=True)
    booking_id = serializers.PrimaryKeyRelatedField(source="booking", read_only=True)

    class Meta:
        model = Notification
        fields = ("id", "user", "message", "is_read", "booking_id", "created_at")
        read_only_fields = ("id", "user", "created_at")


class WSTicketSerializer(serializers.Serializer):
    ticket = serializers.UUIDField(read_only=True)
