"""
All heavy computation for admin analytics lives here.
"""
from datetime import timedelta
from django.utils import timezone
from django.db.models import Sum, Avg, Count, Q, FloatField
from django.db.models.functions import TruncDate, TruncWeek
from django.contrib.auth import get_user_model

from apps.analytics.models import ActivityLog, StudySession, PerformanceSnapshot
from apps.quiz.models import QuizAttempt
from apps.materials.models import Material   # adjust to your actual path
from apps.quiz.models import Quiz

User = get_user_model()


def get_admin_dashboard() -> dict:
    now      = timezone.now()
    today    = now.date()
    week_ago = today - timedelta(days=6)
    month_ago= today - timedelta(days=29)

    # ── Platform totals ───────────────────────────────────────────
    total_students  = User.objects.filter(role='student').count()
    total_admins    = User.objects.filter(role='admin').count()
    total_materials = Material.objects.count()
    total_quizzes   = Quiz.objects.count()

    # ── Active users — had activity in last 7 days ────────────────
    active_user_ids = (
        ActivityLog.objects
        .filter(created_at__date__gte=week_ago)
        .values_list('user_id', flat=True)
        .distinct()
    )
    active_users_count = active_user_ids.count()

    # ── New students this week ─────────────────────────────────────
    new_students_week = User.objects.filter(
        role='student', date_joined__date__gte=week_ago
    ).count()

    # ── Average student performance ───────────────────────────────
    avg_platform_score = round(
        QuizAttempt.objects.aggregate(a=Avg('score'))['a'] or 0, 1
    )

    # ── Daily activity — last 30 days ─────────────────────────────
    daily_activity = list(
        ActivityLog.objects
        .filter(created_at__date__gte=month_ago)
        .annotate(day=TruncDate('created_at'))
        .values('day')
        .annotate(count=Count('id'))
        .order_by('day')
    )
    daily_activity_chart = [
        {
            'date':  str(month_ago + timedelta(days=i)),
            'label': (month_ago + timedelta(days=i)).strftime('%b %d'),
            'count': next(
                (r['count'] for r in daily_activity
                 if str(r['day']) == str(month_ago + timedelta(days=i))),
                0
            ),
        }
        for i in range(30)
    ]

    # ── Activity type breakdown (platform-wide) ───────────────────
    platform_activity_breakdown = list(
        ActivityLog.objects
        .values('activity_type')
        .annotate(count=Count('id'))
        .order_by('-count')
    )

    # ── Top 10 students by study time ─────────────────────────────
    top_students_study = list(
        StudySession.objects
        .filter(is_active=False)
        .values('user__username', 'user__email')
        .annotate(total_mins=Sum('duration_secs'))
        .order_by('-total_mins')[:10]
    )
    for s in top_students_study:
        s['total_mins'] = round((s['total_mins'] or 0) / 60, 1)

    # ── Top 10 students by quiz score ─────────────────────────────
    top_students_quiz = list(
        QuizAttempt.objects
        .values('user__username', 'user__email')
        .annotate(avg_score=Avg('score'), attempts=Count('id'))
        .order_by('-avg_score')[:10]
    )
    for s in top_students_quiz:
        s['avg_score'] = round(s['avg_score'] or 0, 1)

    # ── Most viewed materials ─────────────────────────────────────
    most_viewed = list(
        ActivityLog.objects
        .filter(activity_type='pdf_view')
        .values('content_title', 'content_id')
        .annotate(views=Count('id'))
        .order_by('-views')[:10]
    )

    # ── Weekly new student registrations (last 8 weeks) ───────────
    eight_weeks_ago = today - timedelta(weeks=8)
    weekly_signups = list(
        User.objects
        .filter(role='student', date_joined__date__gte=eight_weeks_ago)
        .annotate(week=TruncWeek('date_joined'))
        .values('week')
        .annotate(count=Count('id'))
        .order_by('week')
    )

    # ── Quiz attempts over last 30 days ───────────────────────────
    quiz_attempts_daily = list(
        QuizAttempt.objects
        .filter(attempted_at__date__gte=month_ago)
        .annotate(day=TruncDate('attempted_at'))
        .values('day')
        .annotate(count=Count('id'), avg_score=Avg('score'))
        .order_by('day')
    )

    return {
        # Totals
        'total_students':       total_students,
        'total_admins':         total_admins,
        'total_materials':      total_materials,
        'total_quizzes':        total_quizzes,
        'active_users_week':    active_users_count,
        'new_students_week':    new_students_week,
        'avg_platform_score':   avg_platform_score,

        # Charts
        'daily_activity_chart':       daily_activity_chart,
        'platform_activity_breakdown': platform_activity_breakdown,
        'quiz_attempts_daily':        quiz_attempts_daily,
        'weekly_signups':             weekly_signups,

        # Leaderboards
        'top_students_study': top_students_study,
        'top_students_quiz':  top_students_quiz,
        'most_viewed_materials': most_viewed,
    }


def get_per_student_report(user_id: int) -> dict:
    """Admin can pull a full report for any individual student."""
    try:
        student = User.objects.get(pk=user_id, role='student')
    except User.DoesNotExist:
        return {}

    logs   = ActivityLog.objects.filter(user=student)
    counts = logs.aggregate(
        pdfs       = Count('id', filter=Q(activity_type='pdf_view')),
        videos     = Count('id', filter=Q(activity_type='video_watch')),
        summaries  = Count('id', filter=Q(activity_type='summary_view')),
        flashcards = Count('id', filter=Q(activity_type='flashcard_review')),
        quizzes    = Count('id', filter=Q(activity_type='quiz_attempt')),
        chats      = Count('id', filter=Q(activity_type='chat_message')),
    )
    study_secs = (
        StudySession.objects.filter(user=student, is_active=False)
        .aggregate(t=Sum('duration_secs'))['t'] or 0
    )
    quiz_stats = QuizAttempt.objects.filter(user=student).aggregate(
        avg=Avg('score'), total=Count('id')
    )

    return {
        'student': {
            'id':       student.pk,
            'username': student.username,
            'email':    student.email,
        },
        'study_time_mins':  round(study_secs / 60, 1),
        'avg_quiz_score':   round(quiz_stats['avg'] or 0, 1),
        'quizzes_taken':    quiz_stats['total'],
        'pdfs_viewed':      counts['pdfs'],
        'videos_watched':   counts['videos'],
        'summaries_read':   counts['summaries'],
        'flashcards_done':  counts['flashcards'],
        'chatbot_messages': counts['chats'],
        'snapshots': list(
            PerformanceSnapshot.objects
            .filter(user=student)
            .order_by('-date')[:30]
            .values()
        ),
    }