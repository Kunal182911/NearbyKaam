import os

from channels.auth import AuthMiddlewareStack
from channels.routing import ProtocolTypeRouter, URLRouter
from channels.security.websocket import AllowedHostsOriginValidator
from django.core.asgi import get_asgi_application
from django.urls import include, path

os.environ.setdefault("DJANGO_SETTINGS_MODULE", "nearbykaaam_backend.settings")

django_asgi_app = get_asgi_application()

from notifications.consumers import ChatConsumer, InspectionConsumer, NotificationConsumer  # noqa: E402
from notifications.middleware import TicketAuthMiddleware  # noqa: E402

application = ProtocolTypeRouter(
    {
        "http": django_asgi_app,
        "websocket": TicketAuthMiddleware(
            AuthMiddlewareStack(
                URLRouter(
                    [
                        path("ws/notifications/", NotificationConsumer.as_asgi()),
                        path("ws/chat/<int:booking_id>/", ChatConsumer.as_asgi()),
                        path("ws/inspection/<int:booking_id>/", InspectionConsumer.as_asgi()),
                    ]
                )
            ),
        ),
    }
)
