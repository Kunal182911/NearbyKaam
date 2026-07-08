import uuid
from pathlib import Path

from django.conf import settings
from django.db import models


def booking_photo_upload_path(_instance, filename):
    extension = Path(filename).suffix.lower() or ".jpg"
    return f"booking_photos/{uuid.uuid4()}{extension}"


class Booking(models.Model):
    class Status(models.TextChoices):
        REQUESTED = "requested", "Requested"
        INSPECTION_REQUESTED = "inspection_requested", "Inspection Requested"
        ONGOING_INSPECTION = "ongoing_inspection", "Ongoing Inspection"
        QUOTED = "quoted", "Quoted"
        CONFIRMED = "confirmed", "Confirmed"
        IN_PROGRESS = "in_progress", "In Progress"
        COMPLETED = "completed", "Completed"
        CANCELLED = "cancelled", "Cancelled"
        DISPUTED = "disputed", "Disputed"

    VALID_TRANSITIONS = {
        Status.REQUESTED: {Status.INSPECTION_REQUESTED, Status.CONFIRMED, Status.CANCELLED, Status.DISPUTED},
        Status.INSPECTION_REQUESTED: {Status.ONGOING_INSPECTION, Status.QUOTED, Status.CONFIRMED, Status.CANCELLED, Status.DISPUTED},
        Status.ONGOING_INSPECTION: {Status.QUOTED, Status.CANCELLED, Status.DISPUTED},
        Status.QUOTED: {Status.CONFIRMED, Status.CANCELLED, Status.DISPUTED},
        Status.CONFIRMED: {Status.IN_PROGRESS, Status.CANCELLED, Status.DISPUTED},
        Status.IN_PROGRESS: {Status.COMPLETED, Status.CANCELLED, Status.DISPUTED},
        Status.COMPLETED: {Status.DISPUTED},
        Status.CANCELLED: set(),
        Status.DISPUTED: set(),
    }

    ROLE_TRANSITIONS = {
        "customer": {
            Status.REQUESTED: {Status.CANCELLED, Status.DISPUTED},
            Status.INSPECTION_REQUESTED: {Status.CANCELLED, Status.DISPUTED},
            Status.ONGOING_INSPECTION: {Status.CANCELLED, Status.DISPUTED},
            Status.QUOTED: {Status.CONFIRMED, Status.CANCELLED, Status.DISPUTED},
            Status.CONFIRMED: {Status.CANCELLED, Status.DISPUTED},
            Status.IN_PROGRESS: {Status.CANCELLED, Status.DISPUTED},
            Status.COMPLETED: {Status.DISPUTED},
            Status.CANCELLED: set(),
            Status.DISPUTED: set(),
        },
        "provider": {
            Status.REQUESTED: {Status.INSPECTION_REQUESTED, Status.CONFIRMED, Status.CANCELLED, Status.DISPUTED},
            Status.INSPECTION_REQUESTED: {Status.ONGOING_INSPECTION, Status.QUOTED, Status.CONFIRMED, Status.CANCELLED, Status.DISPUTED},
            Status.ONGOING_INSPECTION: {Status.QUOTED, Status.CANCELLED, Status.DISPUTED},
            Status.QUOTED: {Status.CONFIRMED, Status.CANCELLED, Status.DISPUTED},
            Status.CONFIRMED: {Status.IN_PROGRESS, Status.CANCELLED, Status.DISPUTED},
            Status.IN_PROGRESS: {Status.COMPLETED, Status.CANCELLED, Status.DISPUTED},
            Status.COMPLETED: {Status.DISPUTED},
            Status.CANCELLED: set(),
            Status.DISPUTED: set(),
        },
    }

    customer = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="bookings_as_customer",
    )
    provider = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="bookings_as_provider",
    )
    category = models.ForeignKey(
        "providers.ServiceCategory",
        on_delete=models.SET_NULL,
        null=True,
        blank=True,
        related_name="bookings",
    )
    description = models.TextField()
    photo = models.ImageField(upload_to=booking_photo_upload_path, blank=True, null=True)
    status = models.CharField(max_length=32, choices=Status.choices, default=Status.REQUESTED)
    quoted_price = models.DecimalField(max_digits=10, decimal_places=2, null=True, blank=True)
    scheduled_time = models.DateTimeField(null=True, blank=True)
    live_estimate = models.JSONField(null=True, blank=True)
    admin_notes = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Booking {self.id} - {self.customer_id} -> {self.provider_id}"

    def allowed_transitions_for(self, user):
        return self.ROLE_TRANSITIONS.get(user.role, {}).get(self.status, set())

    def can_transition_to(self, new_status, user):
        return new_status in self.allowed_transitions_for(user)


class VideoInspection(models.Model):
    class Status(models.TextChoices):
        REQUESTED = "requested", "Requested"
        ONGOING = "ongoing", "Ongoing"
        COMPLETED = "completed", "Completed"
        SKIPPED = "skipped", "Skipped"

    booking = models.OneToOneField("bookings.Booking", on_delete=models.CASCADE, related_name="video_inspection")
    room_id = models.UUIDField(default=uuid.uuid4, unique=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.REQUESTED)
    started_at = models.DateTimeField(null=True, blank=True)
    ended_at = models.DateTimeField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ["-created_at"]

    def __str__(self):
        return f"Inspection {self.room_id} for booking {self.booking_id}"
