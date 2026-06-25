from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView
from .views import (
    # ── existing ──────────────────────────────────────────────
    RegisterView,
    UserListView,
    UserDetailView,
    EmailLoginView,
    ForgotPasswordView,
    ResetPasswordView,
    VerifyResetTokenView,
    # ── new whitelist ─────────────────────────────────────────
    StudentWhitelistListCreateView,
    StudentWhitelistDetailView,
    ToggleStudentAccessView,
    WhitelistStatsView,
)

urlpatterns = [
    # ── Auth ──────────────────────────────────────────────────
    path('auth/register/',               RegisterView.as_view(),         name='register'),
    path('auth/login/',                  EmailLoginView.as_view(),        name='login'),
    path('auth/refresh/',                TokenRefreshView.as_view(),      name='refresh'),

    # ── Password reset ─────────────────────────────────────────
    path('auth/forgot-password/',        ForgotPasswordView.as_view(),    name='forgot-password'),
    path('auth/reset-password/',         ResetPasswordView.as_view(),     name='reset-password'),
    path('auth/reset-password/verify/',  VerifyResetTokenView.as_view(),  name='verify-reset-token'),

    # ── Users ──────────────────────────────────────────────────
    path('users/',                       UserListView.as_view(),          name='users-list'),
    path('users/<int:pk>/',              UserDetailView.as_view(),        name='user-detail'),

    # ── Admin: student whitelist ───────────────────────────────
    path('admin/students/',              StudentWhitelistListCreateView.as_view(), name='whitelist-list'),
    path('admin/students/stats/',        WhitelistStatsView.as_view(),            name='whitelist-stats'),
    path('admin/students/<int:pk>/',     StudentWhitelistDetailView.as_view(),    name='whitelist-detail'),
    path('admin/students/<int:pk>/toggle/', ToggleStudentAccessView.as_view(),    name='whitelist-toggle'),
]