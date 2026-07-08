import json
import time
from channels.generic.websocket import AsyncWebsocketConsumer
from channels.db import database_sync_to_async
from django.utils import timezone
from django.contrib.auth import get_user_model

from bookings.models import Booking, VideoInspection
from notifications.models import Notification

User = get_user_model()


class NotificationConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.user = self.scope.get("user")
        if not self.user or self.user.is_anonymous:
            await self.close(code=4401)
            return
            
        self.channel_group_name = f"notifications.{self.user.id}"
        await self.channel_layer.group_add(self.channel_group_name, self.channel_name)
        await self.accept()

    async def disconnect(self, close_code):
        if hasattr(self, 'channel_group_name'):
            await self.channel_layer.group_discard(self.channel_group_name, self.channel_name)

    async def notification_message(self, event):
        payload = event.get("payload", {})
        await self.send(text_data=json.dumps(payload))


class ChatConsumer(AsyncWebsocketConsumer):
    RATE_LIMIT_SECONDS = 1
    RATE_LIMIT_MAX = 3

    async def connect(self):
        self.user = self.scope.get("user")
        if not self.user or self.user.is_anonymous:
            await self.close(code=4401)
            return
            
        self.booking_id = self.scope.get("url_route", {}).get("kwargs", {}).get("booking_id")
        booking = await self._get_booking(self.booking_id)
        
        if not booking:
            await self.close(code=4404)
            return
            
        if self.user.id not in (booking.customer_id, booking.provider_id):
            await self.close(code=4403)
            return
            
        self.channel_group_name = f"chat.{self.booking_id}"
        self._message_timestamps = []
        
        await self.channel_layer.group_add(self.channel_group_name, self.channel_name)
        await self.accept()

    async def receive(self, text_data=None, bytes_data=None):
        if not self._allow_message():
            await self.send(text_data=json.dumps({"error": "Too many messages. Please slow down."}))
            return
            
        payload = json.loads(text_data or "{}")
        content = (payload.get("content") or "").strip()
        if not content:
            return
            
        message = await self._save_message(self.booking_id, self.user, content)
        message_data = {
            "id": str(message.id),
            "booking_id": message.booking_id,
            "sender_id": message.sender_id,
            "content": message.content,
            "created_at": message.created_at.isoformat(),
        }
        
        await self.channel_layer.group_send(
            self.channel_group_name,
            {"type": "chat_message", "payload": message_data}
        )

    async def disconnect(self, close_code):
        if hasattr(self, 'channel_group_name'):
            await self.channel_layer.group_discard(self.channel_group_name, self.channel_name)

    async def chat_message(self, event):
        payload = event.get("payload", {})
        await self.send(text_data=json.dumps(payload))

    def _allow_message(self):
        now = time.time()
        self._message_timestamps = [ts for ts in self._message_timestamps if now - ts < self.RATE_LIMIT_SECONDS]
        if len(self._message_timestamps) >= self.RATE_LIMIT_MAX:
            return False
        self._message_timestamps.append(now)
        return True

    @database_sync_to_async
    def _get_booking(self, booking_id):
        try:
            return Booking.objects.select_related("customer", "provider").get(pk=booking_id)
        except Booking.DoesNotExist:
            return None

    @database_sync_to_async
    def _save_message(self, booking_id, user, content):
        from chat.models import Message
        return Message.objects.create(booking_id=booking_id, sender=user, content=content)


class InspectionConsumer(AsyncWebsocketConsumer):
    async def connect(self):
        self.user = self.scope.get("user")
        if not self.user or self.user.is_anonymous:
            await self.close(code=4401)
            return
            
        self.booking_id = self.scope.get("url_route", {}).get("kwargs", {}).get("booking_id")
        booking = await self._get_booking(self.booking_id)
        
        if not booking:
            await self.close(code=4404)
            return
            
        if self.user.id not in (booking.customer_id, booking.provider_id):
            await self.close(code=4403)
            return

        query_string = (self.scope.get("query_string") or b"").decode("utf-8", errors="replace")
        self.call_type = "voice" if "type=voice" in query_string else "video"
        
        if self.call_type == "voice":
            self.channel_group_name = f"voice.{self.booking_id}"
        else:
            self.channel_group_name = f"inspection.{self.booking_id}"
            
        await self.channel_layer.group_add(self.channel_group_name, self.channel_name)
        
        if self.call_type != "voice":
            await self._start_inspection(self.booking_id)
                    
        await self.accept()

    async def receive(self, text_data=None, bytes_data=None):
        payload = json.loads(text_data or "{}")
        await self.channel_layer.group_send(
            self.channel_group_name, 
            {"type": "inspection_message", "payload": payload}
        )

    async def disconnect(self, close_code):
        if hasattr(self, 'channel_group_name'):
            await self.channel_layer.group_discard(self.channel_group_name, self.channel_name)

    async def inspection_message(self, event):
        payload = event.get("payload", {})
        await self.send(text_data=json.dumps(payload))

    @database_sync_to_async
    def _get_booking(self, booking_id):
        try:
            return Booking.objects.select_related("customer", "provider").get(pk=booking_id)
        except Booking.DoesNotExist:
            return None

    @database_sync_to_async
    def _get_or_create_inspection(self, booking_id):
        inspection, _created = VideoInspection.objects.get_or_create(
            booking_id=booking_id,
            defaults={"status": VideoInspection.Status.REQUESTED},
        )
        return inspection

    @database_sync_to_async
    def _start_inspection(self, booking_id):
        booking = Booking.objects.get(pk=booking_id)
        inspection, _created = VideoInspection.objects.get_or_create(
            booking=booking,
            defaults={"status": VideoInspection.Status.REQUESTED},
        )
        if inspection.status == VideoInspection.Status.REQUESTED:
            inspection.status = VideoInspection.Status.ONGOING
            inspection.started_at = timezone.now()
            inspection.save(update_fields=["status", "started_at"])
        if booking.status != Booking.Status.ONGOING_INSPECTION:
            booking.status = Booking.Status.ONGOING_INSPECTION
            booking.save(update_fields=["status", "updated_at"])
        return inspection


def send_notification_to_user(user_id, message, booking_id=None):
    from channels.layers import get_channel_layer
    from asgiref.sync import async_to_sync
    from notifications.serializers import NotificationSerializer

    notification = Notification.objects.create(
        user_id=user_id,
        message=message,
        booking_id=booking_id,
    )
    payload = NotificationSerializer(notification).data
    channel_layer = get_channel_layer()
    notification_payload = {
        "type": "notification.message",
        "payload": payload,
    }
    async_to_sync(channel_layer.group_send)(f"notifications.{user_id}", notification_payload)
