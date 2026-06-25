from django.urls import path
from .views import (
    # Student
    StudentReviewListCreateView,
    StudentReviewDetailView,
    # Admin
    AdminReviewListView,
    AdminReviewDetailView,
    AdminReviewActionView,
    AdminReviewDeleteView,
    AdminReviewStatsView,
)

urlpatterns = [
    # ── Student ───────────────────────────────────────────────────
    path('my/',         StudentReviewListCreateView.as_view(), name='my-reviews'),
    path('my/<int:pk>/',StudentReviewDetailView.as_view(),     name='my-review-detail'),

    # ── Admin ─────────────────────────────────────────────────────
    path('admin/',                   AdminReviewListView.as_view(),   name='admin-reviews'),
    path('admin/stats/',             AdminReviewStatsView.as_view(),  name='admin-review-stats'),
    path('admin/<int:pk>/',          AdminReviewDetailView.as_view(), name='admin-review-detail'),
    path('admin/<int:pk>/action/',   AdminReviewActionView.as_view(), name='admin-review-action'),
    path('admin/<int:pk>/delete/',   AdminReviewDeleteView.as_view(), name='admin-review-delete'),
]