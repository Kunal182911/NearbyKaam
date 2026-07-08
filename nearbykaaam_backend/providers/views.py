from rest_framework import generics, permissions, status
from rest_framework.parsers import FormParser, MultiPartParser
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import ProviderProfile, ServiceCategory
from .pagination import ProviderPagination
from .serializers import (
    ProviderProfileUpdateSerializer,
    PublicProviderSerializer,
    ServiceCategorySerializer,
)


class ServiceCategoryListView(generics.ListAPIView):
    queryset = ServiceCategory.objects.all()
    serializer_class = ServiceCategorySerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = None


class ProviderListView(generics.ListAPIView):
    serializer_class = PublicProviderSerializer
    permission_classes = [permissions.AllowAny]
    pagination_class = ProviderPagination

    def get_queryset(self):
        queryset = (
            ProviderProfile.objects.select_related("user")
            .prefetch_related("categories")
            .filter(user__role="provider", user__is_active=True)
        )

        category = self.request.query_params.get("category")
        city = self.request.query_params.get("city")
        min_rating = self.request.query_params.get("min_rating")

        if category:
            if category.isdigit():
                queryset = queryset.filter(categories__id=category)
            else:
                queryset = queryset.filter(categories__slug=category)

        if city:
            queryset = queryset.filter(service_area__icontains=city.strip())

        if min_rating:
            queryset = queryset.filter(avg_rating__gte=min_rating)

        return queryset.distinct()


class ProviderDetailView(generics.RetrieveAPIView):
    serializer_class = PublicProviderSerializer
    permission_classes = [permissions.AllowAny]
    queryset = (
        ProviderProfile.objects.select_related("user")
        .prefetch_related("categories")
        .filter(user__role="provider", user__is_active=True)
    )


class ProviderMeView(APIView):
    permission_classes = [permissions.IsAuthenticated]
    parser_classes = [MultiPartParser, FormParser]

    def _get_profile(self, request):
        if request.user.role != "provider":
            return None
        profile, _created = ProviderProfile.objects.get_or_create(user=request.user)
        return profile

    def get(self, request):
        profile = self._get_profile(request)
        if profile is None:
            return Response(
                {"detail": "Only providers can manage a provider profile."},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = ProviderProfileUpdateSerializer(
            profile,
            context={"request": request},
        )
        return Response(serializer.data)

    def put(self, request):
        profile = self._get_profile(request)
        if profile is None:
            return Response(
                {"detail": "Only providers can manage a provider profile."},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = ProviderProfileUpdateSerializer(
            profile,
            data=request.data,
            partial=True,
            context={"request": request},
        )
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(serializer.data)
