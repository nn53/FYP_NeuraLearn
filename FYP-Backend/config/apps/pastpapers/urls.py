from django.urls import path
from .views import (
    PastPaperUploadView,
    PastPaperDeleteView,
    AdminPastPaperListView,
    StudentPastPaperListView,
    PastPaperDetailView,
)

urlpatterns = [
    # Student
    path("",                          StudentPastPaperListView.as_view(), name="pastpaper-list"),
    path("<int:pk>/",                 PastPaperDetailView.as_view(),      name="pastpaper-detail"),

    # Admin
    path("upload/",                   PastPaperUploadView.as_view(),      name="pastpaper-upload"),
    path("<int:pk>/delete/",          PastPaperDeleteView.as_view(),      name="pastpaper-delete"),
    path("admin/",                    AdminPastPaperListView.as_view(),   name="pastpaper-admin-list"),
]