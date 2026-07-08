from django.shortcuts import get_object_or_404
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from bookings.models import Booking
from users.models import User
from providers.models import ProviderProfile
from .models import Review
from .serializers import ReviewCreateSerializer, ReviewSerializer


class BookingReviewCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, booking_id):
        booking = get_object_or_404(Booking, pk=booking_id)
        if booking.customer != request.user:
            return Response({"detail": "Only the customer can review this booking."}, status=status.HTTP_403_FORBIDDEN)
        if booking.status != Booking.Status.COMPLETED:
            return Response({"detail": "Booking must be completed before review."}, status=status.HTTP_400_BAD_REQUEST)
        if Review.objects.filter(booking=booking, customer=request.user).exists():
            return Response({"detail": "You have already reviewed this booking."}, status=status.HTTP_400_BAD_REQUEST)

        serializer = ReviewCreateSerializer(data=request.data, context={"request": request, "booking": booking})
        serializer.is_valid(raise_exception=True)
        review = serializer.save()
        return Response(ReviewSerializer(review).data, status=status.HTTP_201_CREATED)


class ProviderReviewListView(APIView):
    permission_classes = [permissions.AllowAny]

    def get(self, request, provider_id):
        profile = get_object_or_404(ProviderProfile, pk=provider_id)
        reviews = Review.objects.filter(provider=profile.user).select_related("customer")

        page_size = min(int(request.query_params.get("page_size", 10)), 50)
        page = max(int(request.query_params.get("page", 1)), 1)
        start = (page - 1) * page_size
        end = start + page_size
        page_items = reviews[start:end]

        serializer = ReviewSerializer(page_items, many=True)
        return Response({
            "count": reviews.count(),
            "page": page,
            "page_size": page_size,
            "results": serializer.data,
        })
