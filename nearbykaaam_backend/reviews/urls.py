from django.urls import path

from .views import BookingReviewCreateView, ProviderReviewListView


urlpatterns = [
    path("bookings/<int:booking_id>/review/", BookingReviewCreateView.as_view(), name="booking-review"),
    path("providers/<int:provider_id>/reviews/", ProviderReviewListView.as_view(), name="provider-reviews"),
]
