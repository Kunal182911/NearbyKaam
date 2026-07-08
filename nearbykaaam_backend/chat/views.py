from django.shortcuts import get_object_or_404
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from bookings.models import Booking
from chat.models import Message
from chat.serializers import MessageSerializer


class BookingMessageListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request, booking_id):
        booking = get_object_or_404(Booking, pk=booking_id)
        if request.user not in (booking.customer, booking.provider) and not request.user.is_staff:
            return Response({"detail": "Not found."}, status=status.HTTP_404_NOT_FOUND)

        messages = Message.objects.filter(booking=booking).select_related("sender")
        serializer = MessageSerializer(messages, many=True)
        return Response(serializer.data)
