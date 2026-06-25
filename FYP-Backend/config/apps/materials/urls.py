# apps/materials/urls.py

from django.urls import path
from .views import (
    MaterialCreateView,
    MaterialListView,
    PendingMaterialListView,
    MaterialDetailView,
    ApproveMaterialView,
    MaterialProxyView,
    MaterialQueryView,
)

urlpatterns = [
    path("",                   MaterialListView.as_view(),        name="material-list"),
    path("create/",            MaterialCreateView.as_view(),      name="material-create"),
    path("pending/",           PendingMaterialListView.as_view(), name="material-pending"),
    path("query/",             MaterialQueryView.as_view(),       name="material-query"),
    path("<int:pk>/",          MaterialDetailView.as_view(),      name="material-detail"),
    path("<int:pk>/approve/",  ApproveMaterialView.as_view(),     name="material-approve"),
    path("<int:pk>/proxy/",    MaterialProxyView.as_view(),       name="material-proxy"),
]