# config/apps/chat/urls.py
from django.urls import path
from .views import (
    AdminDepartmentListCreateView,
    AdminDepartmentDestroyView,
    ChatListView,
    ChatDetailView,
    MessageListCreateView,
    MessageUpdateDestroyView,
    MarkChatReadView,
    StartChatView,
    UnreadCountView,
    StudentChatProfileView,
)

urlpatterns = [
    # ── Admin department management ──────────────────────────────────────────
    path(
        "admin-departments/",
        AdminDepartmentListCreateView.as_view(),
        name="admin-department-list-create",
    ),
    path(
        "admin-departments/<int:pk>/",
        AdminDepartmentDestroyView.as_view(),
        name="admin-department-destroy",
    ),

    # ── Student profile info (auto-fills dept/semester in StartChatForm) ─────
    path(
        "my-profile/",
        StudentChatProfileView.as_view(),
        name="student-chat-profile",
    ),

    # ── Student starts a new chat ────────────────────────────────────────────
    path("start/",   StartChatView.as_view(),   name="chat-start"),

    # ── Chat list / detail ───────────────────────────────────────────────────
    path("",         ChatListView.as_view(),    name="chat-list"),
    path("<int:pk>/", ChatDetailView.as_view(), name="chat-detail"),

    # ── Messages in a chat ───────────────────────────────────────────────────
    path(
        "<int:chat_pk>/messages/",
        MessageListCreateView.as_view(),
        name="message-list-create",
    ),

    # ── Single message edit / delete ─────────────────────────────────────────
    path(
        "messages/<int:pk>/",
        MessageUpdateDestroyView.as_view(),
        name="message-detail",
    ),

    # ── Mark all messages in a chat as read ──────────────────────────────────
    path(
        "<int:chat_pk>/read/",
        MarkChatReadView.as_view(),
        name="chat-mark-read",
    ),

    # ── Unread badge count ───────────────────────────────────────────────────
    path("unread/", UnreadCountView.as_view(), name="chat-unread-count"),
]