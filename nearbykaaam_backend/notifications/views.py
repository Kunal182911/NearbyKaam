import uuid

from django.conf import settings
from django.utils import timezone
from rest_framework import permissions, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import Notification
from .serializers import NotificationSerializer


class NotificationListView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def get(self, request):
        notifications = Notification.objects.filter(user=request.user)
        serializer = NotificationSerializer(notifications, many=True)
        return Response(serializer.data)


class NotificationMarkReadView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def patch(self, request, notification_id):
        try:
            notification = Notification.objects.get(pk=notification_id, user=request.user)
        except Notification.DoesNotExist:
            return Response({"detail": "Notification not found."}, status=status.HTTP_404_NOT_FOUND)

        notification.is_read = True
        notification.save(update_fields=["is_read"])
        serializer = NotificationSerializer(notification)
        return Response(serializer.data)


class WSTicketCreateView(APIView):
    permission_classes = [permissions.IsAuthenticated]

    def post(self, request):
        ticket = str(uuid.uuid4())
        expiry = timezone.now() + settings.WS_TICKET_LIFETIME
        session_key = f"{settings.AUTH_WS_TICKET_SESSION_KEY}_{ticket}"
        request.session[session_key] = {
            "user_id": request.user.id,
            "created_at": timezone.now().isoformat(),
        }
        request.session.modified = True
        return Response({"ticket": ticket, "expires_at": expiry.isoformat()}, status=status.HTTP_201_CREATED)
