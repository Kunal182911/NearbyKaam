from django.conf import settings
from django.conf.urls.static import static
from django.contrib import admin
from django.urls import include, path
from django.http import JsonResponse


def health_check(_request):
    return JsonResponse({"status": "ok", "project": "Nearbykaaam"})


urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/health/", health_check, name="health-check"),
    path("api/auth/", include("users.urls")),
    path("api/", include("providers.urls")),
    path("api/", include("bookings.urls")),
    path("api/", include("chat.urls")),
    path("api/", include("notifications.urls")),
    path("api/", include("reviews.urls")),
]

if settings.DEBUG:
    urlpatterns += static(settings.MEDIA_URL, document_root=settings.MEDIA_ROOT)
