from django.urls import path
from .views import (
    SessionListCreateView,
    SessionDetailView,
    SessionClearView,
    MessageHistoryView,
    StudentChatView,
    StudentPDFUploadView,
    AdminChatView,
    AdminFileUploadChatView,
    AdminGenerateReportView,
)

urlpatterns = [
    # ── Shared ────────────────────────────────────────────────────────────────
    path('sessions/',                           SessionListCreateView.as_view(),  name='session-list'),
    path('sessions/<int:pk>/',                  SessionDetailView.as_view(),      name='session-detail'),
    path('sessions/<int:pk>/clear/',            SessionClearView.as_view(),       name='session-clear'),
    path('sessions/<int:session_id>/messages/', MessageHistoryView.as_view(),     name='message-history'),

    # ── Student ───────────────────────────────────────────────────────────────
    path('student/send/',        StudentChatView.as_view(),       name='student-chat'),
    path('student/upload-pdf/',  StudentPDFUploadView.as_view(),  name='student-pdf-upload'),

    # ── Admin ─────────────────────────────────────────────────────────────────
    path('admin/send/',    AdminChatView.as_view(),          name='admin-chat'),
    path('admin/upload/',  AdminFileUploadChatView.as_view(), name='admin-file-upload'),
    path('admin/report/',  AdminGenerateReportView.as_view(), name='admin-report'),
]