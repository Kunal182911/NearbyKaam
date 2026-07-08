from django.urls import path

from .views import (
    BookingDetailView,
    BookingListCreateView,
    BookingQuoteView,
    BookingStatusUpdateView,
    InspectionCreateView,
    LiveEstimateView,
)


urlpatterns = [
    path("bookings/", BookingListCreateView.as_view(), name="booking-list-create"),
    path("bookings/<int:booking_id>/", BookingDetailView.as_view(), name="booking-detail"),
    path("bookings/<int:booking_id>/status/", BookingStatusUpdateView.as_view(), name="booking-status"),
    path("bookings/<int:booking_id>/quote/", BookingQuoteView.as_view(), name="booking-quote"),
    path("bookings/<int:booking_id>/inspection/", InspectionCreateView.as_view(), name="booking-inspection"),
    path("bookings/<int:booking_id>/live-estimate/", LiveEstimateView.as_view(), name="booking-live-estimate"),
]
