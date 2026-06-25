
from datetime import timedelta
from django.utils import timezone
from rest_framework import generics, permissions, status
from rest_framework.views import APIView
from rest_framework.response import Response
from django.db.models import Avg, Sum, Count
 
from .models import ActivityLog, StudySession, PerformanceSnapshot
from .serializers import (
    ActivityLogSerializer,
    StudySessionSerializer,
    PerformanceSnapshotSerializer,
)
from .utils import compute_student_dashboard, update_daily_snapshot
from .permissions import IsStudent, IsAdmin, IsStudentOrAdmin
 
# ── Student: Dashboard ───────────────────────────────────────────
 
class StudentDashboardView(APIView):
    """
    GET /api/analytics/student/dashboard/
    Returns all stats for Dashboard.tsx stat cards + charts.
    Student-only.
    """
    permission_classes = [IsStudent]
 
    def get(self, request):
        data = compute_student_dashboard(request.user)
        return Response(data)
 
 
# ── Student: Quiz Performance ─────────────────────────────────────
 
class StudentQuizPerformanceView(APIView):
    """
    GET /api/analytics/student/quiz-performance/
    Returns quiz attempt history with scores.
    """
    permission_classes = [IsStudent]
 
    def get(self, request):
        logs = ActivityLog.objects.filter(
            user=request.user,
            activity_type='quiz_attempt',
        ).order_by('-created_at')[:20]
 
        attempts = []
        for log in logs:
            attempts.append({
                'id':        log.id,
                'title':     log.content_title or 'Quiz',
                'score':     log.metadata.get('score', 0),
                'total':     log.metadata.get('total', 0),
                'date':      log.created_at.strftime('%b %d, %Y'),
            })
 
        avg = ActivityLog.objects.filter(
            user=request.user, activity_type='quiz_attempt'
        ).aggregate(avg=Avg('metadata__score'))['avg'] or 0
 
        return Response({
            'attempts':  attempts,
            'avg_score': round(avg, 1),
            'total':     len(attempts),
        })
 
 
# ── Activity Log ──────────────────────────────────────────────────
 
class ActivityLogListCreateView(generics.ListCreateAPIView):
    """
    GET  /api/analytics/activity/           → student's own activity
         ?type=pdf_view&days=7              → filter by type / days
    POST /api/analytics/activity/           → log a new activity event
         { activity_type, content_id, content_title, duration_secs, metadata }
    """
    serializer_class   = ActivityLogSerializer
    permission_classes = [IsStudentOrAdmin]
 
    def get_queryset(self):
        user   = self.request.user
        qs     = ActivityLog.objects.filter(user=user)
        params = self.request.query_params
 
        if activity_type := params.get('type'):
            qs = qs.filter(activity_type=activity_type)
 
        if days := params.get('days'):
            try:
                since = timezone.now() - timedelta(days=int(days))
                qs    = qs.filter(created_at__gte=since)
            except ValueError:
                pass
 
        return qs
 
    def perform_create(self, serializer):
        serializer.save(
            user       = self.request.user,
            created_by = self.request.user.username,
            updated_by = self.request.user.username,
        )
 
 
# ── Study Sessions ────────────────────────────────────────────────
 
class SessionStartView(APIView):
    """
    POST /api/analytics/sessions/start/
    Opens a new study session. Returns session id.
    """
    permission_classes = [IsStudentOrAdmin]
 
    def post(self, request):
        # Close any lingering active session first
        StudySession.objects.filter(
            user=request.user, is_active=True
        ).update(
            is_active=False,
            ended_at=timezone.now()
        )
 
        session = StudySession.objects.create(
            user       = request.user,
            created_by = request.user.username,
            updated_by = request.user.username,
        )
        return Response(StudySessionSerializer(session).data, status=status.HTTP_201_CREATED)
 
 
class SessionHeartbeatView(APIView):
    """
    POST /api/analytics/sessions/heartbeat/
    Body: { session_id: <id> }
    Call every 30s to keep session alive + update duration.
    """
    permission_classes = [IsStudentOrAdmin]
 
    def post(self, request):
        session_id = request.data.get('session_id')
        if not session_id:
            return Response({'detail': 'session_id required.'}, status=status.HTTP_400_BAD_REQUEST)
 
        try:
            session = StudySession.objects.get(
                id=session_id, user=request.user, is_active=True
            )
        except StudySession.DoesNotExist:
            return Response({'detail': 'Session not found.'}, status=status.HTTP_404_NOT_FOUND)
 
        now                    = timezone.now()
        session.duration_secs  = int((now - session.started_at).total_seconds())
        session.last_heartbeat = now
        session.updated_by     = request.user.username
        session.save(update_fields=['duration_secs', 'last_heartbeat', 'updated_by', 'updated_at'])
 
        return Response({'duration_secs': session.duration_secs})
 
 
class SessionEndView(APIView):
    """
    POST /api/analytics/sessions/end/
    Body: { session_id: <id> }
    Closes the session and triggers a snapshot update.
    """
    permission_classes = [IsStudentOrAdmin]
 
    def post(self, request):
        session_id = request.data.get('session_id')
        if not session_id:
            return Response({'detail': 'session_id required.'}, status=status.HTTP_400_BAD_REQUEST)
 
        try:
            session = StudySession.objects.get(
                id=session_id, user=request.user, is_active=True
            )
        except StudySession.DoesNotExist:
            return Response({'detail': 'Session not found.'}, status=status.HTTP_404_NOT_FOUND)
 
        now                   = timezone.now()
        session.ended_at      = now
        session.is_active     = False
        session.duration_secs = int((now - session.started_at).total_seconds())
        session.updated_by    = request.user.username
        session.save()
 
        # Update today's snapshot
        update_daily_snapshot(request.user)
 
        return Response(StudySessionSerializer(session).data)
 
 
# ── Snapshots ─────────────────────────────────────────────────────
 
class StudentSnapshotsView(generics.ListAPIView):
    """
    GET /api/analytics/student/snapshots/
        ?days=30    → last N days (default 30)
    Returns daily rolled-up stats for the charts in Analytics.tsx
    """
    serializer_class   = PerformanceSnapshotSerializer
    permission_classes = [IsStudent]
 
    def get_queryset(self):
        days  = int(self.request.query_params.get('days', 30))
        since = timezone.now().date() - timedelta(days=days)
        return PerformanceSnapshot.objects.filter(
            user=self.request.user,
            date__gte=since
        ).order_by('date')
 
 
# ── Admin: Dashboard ──────────────────────────────────────────────
 
class AdminDashboardView(APIView):
    """
    GET /api/analytics/admin/dashboard/
    Platform-wide stats for AdminAnalytics.tsx
    """
    permission_classes = [IsAdmin]
 
    def get(self, request):
        from django.contrib.auth import get_user_model
        User = get_user_model()
 
        now        = timezone.now()
        today      = now.date()
        week_start = today - timedelta(days=today.weekday())
 
        total_students = User.objects.filter(role='student').count()
        active_week    = ActivityLog.objects.filter(
            created_at__date__gte=week_start
        ).values('user').distinct().count()
 
        # Weekly signups — last 8 weeks
        weekly_signups = []
        for i in range(7, -1, -1):
            wk_start = today - timedelta(weeks=i+1)
            wk_end   = today - timedelta(weeks=i)
            count    = User.objects.filter(
                role='student',
                date_joined__date__gte=wk_start,
                date_joined__date__lt=wk_end
            ).count()
            weekly_signups.append({
                'week':  wk_start.strftime('%b %d'),
                'count': count,
            })
 
        # Activity breakdown across all students
        all_logs = ActivityLog.objects.all()
        platform_activity = [
            {'type': 'PDFs',       'count': all_logs.filter(activity_type='pdf_view').count(),         'color': '#06b6d4'},
            {'type': 'Videos',     'count': all_logs.filter(activity_type='video_watch').count(),       'color': '#a855f7'},
            {'type': 'Summaries',  'count': all_logs.filter(activity_type='summary_view').count(),      'color': '#22c55e'},
            {'type': 'Flashcards', 'count': all_logs.filter(activity_type='flashcard_review').count(),  'color': '#f59e0b'},
            {'type': 'Quizzes',    'count': all_logs.filter(activity_type='quiz_attempt').count(),      'color': '#ec4899'},
        ]
 
        # Top 5 students by study time
        top_students = StudySession.objects.filter(
            is_active=False
        ).values('user__username').annotate(
            total_mins=Sum('duration_secs')
        ).order_by('-total_mins')[:5]
 
        top_list = [
            {
                'username':  s['user__username'],
                'study_mins': round((s['total_mins'] or 0) / 60, 1),
            }
            for s in top_students
        ]
 
        avg_platform_score = ActivityLog.objects.filter(
            activity_type='quiz_attempt'
        ).aggregate(avg=Avg('metadata__score'))['avg'] or 0
 
        return Response({
            'total_students':             total_students,
            'active_users_week':          active_week,
            'avg_platform_score':         round(avg_platform_score, 1),
            'total_activities':           all_logs.count(),
            'weekly_signups':             weekly_signups,
            'platform_activity_breakdown': platform_activity,
            'top_students_study':          top_list,
        })
 
 
# ── Admin: All Students List ──────────────────────────────────────
 
class AdminAllStudentsView(APIView):
    """
    GET /api/analytics/admin/students/
        ?search=username&order_by=username
    Student list with their personal stats. Admin-only.
    """
    permission_classes = [IsAdmin]
 
    def get(self, request):
        from django.contrib.auth import get_user_model
        User = get_user_model()
 
        search   = request.query_params.get('search', '')
        order_by = request.query_params.get('order_by', 'username')
 
        students = User.objects.filter(role='student')
        if search:
            students = students.filter(username__icontains=search)
 
        result = []
        for student in students[:50]:   # cap at 50 for performance
            total_secs = StudySession.objects.filter(
                user=student, is_active=False
            ).aggregate(total=Sum('duration_secs'))['total'] or 0
 
            avg_score = ActivityLog.objects.filter(
                user=student, activity_type='quiz_attempt'
            ).aggregate(avg=Avg('metadata__score'))['avg'] or 0
 
            result.append({
                'id':              student.id,
                'username':        student.username,
                'email':           student.email,
                'total_study_mins': round(total_secs / 60, 1),
                'avg_quiz_score':  round(avg_score, 1),
                'total_activities': ActivityLog.objects.filter(user=student).count(),
                'joined':          student.date_joined.strftime('%b %d, %Y'),
            })
 
        # Sort
        reverse = order_by.startswith('-')
        key     = order_by.lstrip('-')
        if key in ('total_study_mins', 'avg_quiz_score', 'total_activities'):
            result.sort(key=lambda x: x.get(key, 0), reverse=True)
 
        return Response({'students': result, 'total': students.count()})