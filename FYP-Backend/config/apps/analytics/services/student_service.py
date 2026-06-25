"""
All heavy computation for student analytics lives here.
Views stay thin — they just call these functions.
"""
from datetime import timedelta
from django.utils import timezone
from django.db.models import Sum, Avg, Count, Q, Max
from django.db.models.functions import TruncDate

from apps.analytics.models import ActivityLog, StudySession, PerformanceSnapshot
from apps.quiz.models import QuizAttempt   # adjust to your actual path


def get_student_dashboard(user) -> dict:
    now      = timezone.now()
    today    = now.date()
    week_ago = today - timedelta(days=6)
    last_week_start = today - timedelta(days=13)
    last_week_end   = today - timedelta(days=7)

    logs = ActivityLog.objects.filter(user=user)

    # ── Study time ────────────────────────────────────────────────
    total_study_secs = (
        StudySession.objects
        .filter(user=user, is_active=False)
        .aggregate(t=Sum('duration_secs'))['t'] or 0
    )

    # ── Content counts ────────────────────────────────────────────
    counts = logs.aggregate(
        pdfs       = Count('id', filter=Q(activity_type='pdf_view')),
        videos     = Count('id', filter=Q(activity_type='video_watch')),
        summaries  = Count('id', filter=Q(activity_type='summary_view')),
        flashcards = Count('id', filter=Q(activity_type='flashcard_review')),
        quizzes    = Count('id', filter=Q(activity_type='quiz_attempt')),
        chats      = Count('id', filter=Q(activity_type='chat_message')),
        total      = Count('id'),
    )

    # ── Quiz performance ──────────────────────────────────────────
    quiz_qs   = QuizAttempt.objects.filter(user=user)
    avg_quiz  = quiz_qs.aggregate(a=Avg('score'))['a'] or 0.0
    best_quiz = quiz_qs.aggregate(b=Max('score'))['b'] or 0.0    # noqa: F821

    recent_quiz_scores = list(
        quiz_qs.order_by('-attempted_at')[:10]
               .values('score', 'attempted_at', 'quiz__title')
    )
    quiz_score_trend = [
        {
            'date':  r['attempted_at'].strftime('%b %d'),
            'score': round(r['score'], 1),
            'quiz':  r.get('quiz__title', ''),
        }
        for r in reversed(recent_quiz_scores)
    ]

    # ── Study streak ──────────────────────────────────────────────
    active_dates = set(
        logs.annotate(d=TruncDate('created_at'))
            .values_list('d', flat=True)
            .distinct()
    )
    streak, check = 0, today
    while check in active_dates:
        streak += 1
        check   = check - timedelta(days=1)

    # ── Daily study time — last 7 days ────────────────────────────
    session_map = {
        row['day']: round(row['mins'] / 60, 1)
        for row in (
            StudySession.objects
            .filter(user=user, is_active=False, started_at__date__gte=week_ago)
            .annotate(day=TruncDate('started_at'))
            .values('day')
            .annotate(mins=Sum('duration_secs'))
            .order_by('day')
        )
    }
    daily_study_mins = [
        {
            'date':  str(week_ago + timedelta(days=i)),
            'label': (week_ago + timedelta(days=i)).strftime('%a'),
            'mins':  session_map.get(week_ago + timedelta(days=i), 0),
        }
        for i in range(7)
    ]

    # ── Activity breakdown ─────────────────────────────────────────
    activity_breakdown = [
        {'type': 'PDFs',       'count': counts['pdfs'],       'color': '#06b6d4'},
        {'type': 'Videos',     'count': counts['videos'],     'color': '#a855f7'},
        {'type': 'Summaries',  'count': counts['summaries'],  'color': '#10b981'},
        {'type': 'Flashcards', 'count': counts['flashcards'], 'color': '#f59e0b'},
        {'type': 'Quizzes',    'count': counts['quizzes'],    'color': '#ef4444'},
        {'type': 'Chatbot',    'count': counts['chats'],      'color': '#ec4899'},
    ]

    # ── Week-over-week ─────────────────────────────────────────────
    def _week_mins(start, end):
        return round(
            (StudySession.objects
             .filter(user=user, is_active=False,
                     started_at__date__range=[start, end])
             .aggregate(t=Sum('duration_secs'))['t'] or 0) / 60, 1
        )

    this_week = _week_mins(week_ago, today)
    last_week = _week_mins(last_week_start, last_week_end)
    week_change = (
        round(((this_week - last_week) / last_week) * 100, 1)
        if last_week > 0 else 0.0
    )

    # ── Chatbot usage ─────────────────────────────────────────────
    chatbot_daily = [
        {
            'date':  str(week_ago + timedelta(days=i)),
            'label': (week_ago + timedelta(days=i)).strftime('%a'),
            'msgs':  logs.filter(
                activity_type='chat_message',
                created_at__date=week_ago + timedelta(days=i)
            ).count(),
        }
        for i in range(7)
    ]

    return {
        # Overview
        'total_study_time_mins': round(total_study_secs / 60, 1),
        'study_streak_days':     streak,
        'total_activities':      counts['total'],
        'avg_quiz_score':        round(avg_quiz, 1),
        'best_quiz_score':       round(best_quiz, 1),
        'quizzes_taken':         counts['quizzes'],

        # Content
        'pdfs_viewed':     counts['pdfs'],
        'videos_watched':  counts['videos'],
        'summaries_read':  counts['summaries'],
        'flashcards_done': counts['flashcards'],
        'chatbot_messages':counts['chats'],

        # Charts
        'daily_study_mins':   daily_study_mins,
        'activity_breakdown': activity_breakdown,
        'quiz_score_trend':   quiz_score_trend,
        'chatbot_daily':      chatbot_daily,

        # Week comparison
        'this_week_mins':  this_week,
        'last_week_mins':  last_week,
        'week_change_pct': week_change,
    }


def get_study_sessions(user, days=30):
    since = timezone.now() - timedelta(days=days)
    return StudySession.objects.filter(
        user=user, is_active=False, started_at__gte=since
    )


def get_quiz_performance(user):
    attempts = (
        QuizAttempt.objects
        .filter(user=user)
        .select_related('quiz')
        .order_by('-attempted_at')
    )
    per_quiz = (
        QuizAttempt.objects
        .filter(user=user)
        .values('quiz__title')
        .annotate(avg=Avg('score'), attempts=Count('id'))
        .order_by('-avg')
    )
    return {
        'attempts':      list(attempts.values('id', 'score', 'attempted_at', 'quiz__title')),
        'per_quiz':      list(per_quiz),
        'avg_score':     round(attempts.aggregate(a=Avg('score'))['a'] or 0, 1),
        'total_attempts':attempts.count(),
    }