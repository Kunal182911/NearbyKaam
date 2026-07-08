from django.urls import path

from .views import (
    ProviderDetailView,
    ProviderListView,
    ProviderMeView,
    ServiceCategoryListView,
)


urlpatterns = [
    path("categories/", ServiceCategoryListView.as_view(), name="category-list"),
    path("providers/", ProviderListView.as_view(), name="provider-list"),
    path("providers/me/", ProviderMeView.as_view(), name="provider-me"),
    path("providers/<int:pk>/", ProviderDetailView.as_view(), name="provider-detail"),
]
