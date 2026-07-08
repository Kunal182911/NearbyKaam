from django.urls import path

from .views import BookingMessageListView


urlpatterns = [
    path("bookings/<int:booking_id>/messages/", BookingMessageListView.as_view(), name="booking-messages"),
]
