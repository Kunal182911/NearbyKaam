from django.http import Http404
from asgiref.sync import async_to_sync
from channels.layers import get_channel_layer
from rest_framework import permissions, status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from notifications.consumers import send_notification_to_user
from users.models import User

from .models import Booking, VideoInspection
from .serializers import (
    BookingCreateSerializer,
    BookingQuoteSerializer,
    BookingSerializer,
    BookingStatusSerializer,
    VideoInspectionSerializer,
    LiveEstimateSerializer,
)


class BookingListCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def get(self, request):
        user = request.user
        status_query = request.query_params.get("status")
        if user.role == User.Role.PROVIDER:
            queryset = Booking.objects.filter(provider=user)
        else:
            queryset = Booking.objects.filter(customer=user)

        if status_query:
            queryset = queryset.filter(status=status_query)

        serializer = BookingSerializer(
            queryset, many=True, context={"request": request}
        )
        return Response(serializer.data)

    def post(self, request):
        serializer = BookingCreateSerializer(
            data=request.data, context={"request": request}
        )
        serializer.is_valid(raise_exception=True)
        booking = serializer.save()
        return Response(
            BookingSerializer(booking, context={"request": request}).data,
            status=status.HTTP_201_CREATED,
        )


class BookingDetailView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def _get_booking(self, booking_id):
        try:
            return Booking.objects.select_related(
                "customer", "provider", "category"
            ).get(pk=booking_id)
        except Booking.DoesNotExist as exc:
            raise Http404 from exc

    def get(self, request, booking_id):
        booking = self._get_booking(booking_id)
        if request.user not in (booking.customer, booking.provider) and not request.user.is_staff:
            return Response(
                {"detail": "You do not have permission to access this booking."},
                status=status.HTTP_403_FORBIDDEN,
            )
        serializer = BookingSerializer(
            booking, context={"request": request}
        )
        return Response(serializer.data)

    def put(self, request, booking_id):
        booking = self._get_booking(booking_id)
        if request.user not in (booking.customer, booking.provider) and not request.user.is_staff:
            return Response(
                {"detail": "You do not have permission to access this booking."},
                status=status.HTTP_403_FORBIDDEN,
            )
        serializer = BookingSerializer(
            booking,
            data=request.data,
            partial=True,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)


class BookingStatusUpdateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def _get_booking(self, booking_id):
        try:
            return Booking.objects.select_related(
                "customer", "provider", "category"
            ).get(pk=booking_id)
        except Booking.DoesNotExist as exc:
            raise Http404 from exc

    def patch(self, request, booking_id):
        booking = self._get_booking(booking_id)
        if request.user not in (booking.customer, booking.provider) and not request.user.is_staff:
            return Response(
                {"detail": "You do not have permission to access this booking."},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = BookingStatusSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        new_status = serializer.validated_data["status"]

        if not booking.can_transition_to(new_status, request.user):
            return Response(
                {"status": [f"Cannot transition from {booking.status} to {new_status}."]},
                status=status.HTTP_400_BAD_REQUEST,
            )

        booking.status = new_status
        booking.save()

        other_user = booking.provider if request.user == booking.customer else booking.customer
        send_notification_to_user(
            other_user.id,
            f"Booking #{booking.id} status updated to {new_status.replace('_', ' ')}.",
            booking_id=booking.id,
        )

        return Response(BookingSerializer(booking, context={"request": request}).data)


class BookingQuoteView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def _get_booking(self, booking_id):
        try:
            return Booking.objects.select_related(
                "customer", "provider", "category"
            ).get(pk=booking_id)
        except Booking.DoesNotExist as exc:
            raise Http404 from exc

    def patch(self, request, booking_id):
        booking = self._get_booking(booking_id)
        if request.user != booking.provider and not request.user.is_staff:
            return Response(
                {"detail": "Only the provider can set a quote."},
                status=status.HTTP_403_FORBIDDEN,
            )

        allowed_statuses = {
            Booking.Status.REQUESTED,
            Booking.Status.INSPECTION_REQUESTED,
            Booking.Status.ONGOING_INSPECTION,
        }
        if booking.status not in allowed_statuses:
            return Response(
                {"detail": f"Quotes are not allowed for bookings in {booking.status} status."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        serializer = BookingQuoteSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        booking.quoted_price = serializer.validated_data["quoted_price"]
        booking.status = Booking.Status.QUOTED
        booking.save()

        send_notification_to_user(
            booking.customer.id,
            f"Provider quoted Rs. {booking.quoted_price} for booking #{booking.id}.",
            booking_id=booking.id,
        )

        return Response(BookingSerializer(booking, context={"request": request}).data)


class InspectionCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request, booking_id):
        booking = Booking.objects.filter(pk=booking_id).first()
        if not booking:
            raise Http404
        if request.user not in (booking.customer, booking.provider) and not request.user.is_staff:
            return Response(
                {"detail": "You do not have permission to access this booking."},
                status=status.HTTP_403_FORBIDDEN,
            )
        if booking.status not in (Booking.Status.REQUESTED, Booking.Status.INSPECTION_REQUESTED):
            return Response(
                {"detail": "Inspection can only be requested from requested or inspection_requested status."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        inspection, _created = VideoInspection.objects.get_or_create(
            booking=booking,
            defaults={"status": VideoInspection.Status.REQUESTED},
        )
        serializer = VideoInspectionSerializer(inspection, context={"request": request})
        return Response(serializer.data, status=status.HTTP_201_CREATED if _created else status.HTTP_200_OK)


class LiveEstimateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, booking_id):
        booking = Booking.objects.filter(pk=booking_id).first()
        if not booking:
            raise Http404
        if request.user != booking.provider and not request.user.is_staff:
            return Response({"detail": "Only the provider can update the live estimate."}, status=status.HTTP_403_FORBIDDEN)

        inspection = getattr(booking, "video_inspection", None)
        if not inspection or inspection.status != VideoInspection.Status.ONGOING:
            return Response({"detail": "Live estimate updates are only allowed during an ongoing inspection."}, status=status.HTTP_400_BAD_REQUEST)

        serializer = LiveEstimateSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        booking.live_estimate = serializer.validated_data["estimate"]
        booking.save(update_fields=["live_estimate", "updated_at"])

        channel_layer = get_channel_layer()
        async_to_sync(channel_layer.group_send)(
            f"inspection.{booking.id}",
            {
                "type": "inspection_message",
                "payload": {
                    "type": "live-estimate",
                    "estimate": booking.live_estimate,
                },
            },
        )
        return Response(BookingSerializer(booking, context={"request": request}).data)
