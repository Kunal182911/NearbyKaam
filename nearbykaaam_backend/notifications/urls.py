from django.urls import path

from .views import NotificationListView, NotificationMarkReadView, WSTicketCreateView


urlpatterns = [
    path("notifications/", NotificationListView.as_view(), name="notification-list"),
    path("notifications/<uuid:notification_id>/read/", NotificationMarkReadView.as_view(), name="notification-mark-read"),
    path("auth/ws-ticket/", WSTicketCreateView.as_view(), name="ws-ticket-create"),
]
