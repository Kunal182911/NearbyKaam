from channels.db import database_sync_to_async
from channels.middleware import BaseMiddleware
from django.conf import settings
from django.contrib.auth import get_user_model
from django.contrib.auth.models import AnonymousUser


User = get_user_model()


class TicketAuthMiddleware(BaseMiddleware):
    async def __call__(self, scope, receive, send):
        scope["user"] = AnonymousUser()
        query_string = (scope.get("query_string") or b"").decode("utf-8", errors="replace")
        params = {}
        for part in query_string.split("&"):
            if "=" in part:
                key, value = part.split("=", 1)
                params[key] = value
        ticket = params.get("ticket")
        if ticket:
            user = await self._authenticate_ticket(ticket)
            if user:
                scope["user"] = user
        return await super().__call__(scope, receive, send)

    @database_sync_to_async
    def _authenticate_ticket(self, ticket):
        session_key = f"{settings.AUTH_WS_TICKET_SESSION_KEY}_{ticket}"
        try:
            from django.contrib.sessions.models import Session
            from django.utils import timezone
            # Find any active session that contains this ticket key
            active_sessions = Session.objects.filter(expire_date__gte=timezone.now())
            for session in active_sessions:
                data = session.get_decoded()
                if session_key in data:
                    user_id = data[session_key].get("user_id")
                    if user_id:
                        try:
                            return User.objects.get(id=user_id)
                        except User.DoesNotExist:
                            return None
        except Exception:
            return None
        return None
