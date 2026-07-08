from django.test import SimpleTestCase
from django.urls import reverse


class BookingUrlsTests(SimpleTestCase):
    def test_booking_list_route_is_available(self):
        self.assertEqual(reverse("booking-list-create"), "/api/bookings/")

    def test_booking_detail_route_is_available(self):
        self.assertEqual(reverse("booking-detail", kwargs={"booking_id": 7}), "/api/bookings/7/")
