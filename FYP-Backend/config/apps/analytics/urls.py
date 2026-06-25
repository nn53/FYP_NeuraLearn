from django.urls import path
from .views import (
    StudentDashboardView,
    StudentQuizPerformanceView,
    ActivityLogListCreateView,
    SessionStartView,
    SessionHeartbeatView,
    SessionEndView,
    StudentSnapshotsView,
    AdminDashboardView,
    AdminAllStudentsView,
)
 
urlpatterns = [
    # ── Student ───────────────────────────────────────────────────
    path('student/dashboard/',       StudentDashboardView.as_view(),       name='student-dashboard'),
    path('student/quiz-performance/',StudentQuizPerformanceView.as_view(), name='student-quiz'),
    path('student/snapshots/',       StudentSnapshotsView.as_view(),       name='student-snapshots'),
 
    # ── Shared (student logs activity, admin reads it) ────────────
    path('activity/',                ActivityLogListCreateView.as_view(),  name='activity-log'),
 
    # ── Sessions ──────────────────────────────────────────────────
    path('sessions/start/',          SessionStartView.as_view(),           name='session-start'),
    path('sessions/heartbeat/',      SessionHeartbeatView.as_view(),       name='session-heartbeat'),
    path('sessions/end/',            SessionEndView.as_view(),             name='session-end'),
 
    # ── Admin ─────────────────────────────────────────────────────
    path('admin/dashboard/',         AdminDashboardView.as_view(),         name='admin-analytics-dashboard'),
    path('admin/students/',          AdminAllStudentsView.as_view(),       name='admin-student-list'),
]