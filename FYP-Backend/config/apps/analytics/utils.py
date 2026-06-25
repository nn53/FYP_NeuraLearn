# apps/analytics/utils.py  — full replacement
from datetime import timedelta
from django.db.models import Sum, Count, Avg, FloatField
from django.db.models.functions import Cast
from django.db.models.expressions import RawSQL
from django.utils import timezone

from .models import ActivityLog, StudySession, PerformanceSnapshot


def _avg_jsonb_score(queryset) -> float:
    result = (
        queryset
        .annotate(
            score_val=Cast(
                RawSQL("(metadata->>'score')", [], output_field=FloatField()),
                output_field=FloatField(),
            )
        )
        .aggregate(avg_score=Avg("score_val"))
    )
    return round(result["avg_score"] or 0.0, 1)


def compute_student_dashboard(user) -> dict:
    now   = timezone.now()
    today = now.date()

    # ── Windows ───────────────────────────────────────────────────────────────
    week_start      = today - timedelta(days=today.weekday())          # Monday
    last_week_start = week_start - timedelta(days=7)
    last_week_end   = week_start - timedelta(days=1)

    all_logs    = ActivityLog.objects.filter(user=user)
    all_quizzes = all_logs.filter(activity_type="quiz_attempt")

    # ── Study time ─────────────────────────────────────────────────────────────
    def _study_mins(start, end=None) -> float:
        qs = StudySession.objects.filter(user=user, is_active=False,
                                         started_at__date__gte=start)
        if end:
            qs = qs.filter(started_at__date__lte=end)
        secs = qs.aggregate(t=Sum("duration_secs"))["t"] or 0
        return round(secs / 60, 1)

    total_study_mins = _study_mins(today - timedelta(days=365))
    this_week_mins   = _study_mins(week_start)
    last_week_mins   = _study_mins(last_week_start, last_week_end)

    if last_week_mins > 0:
        week_change_pct = round((this_week_mins - last_week_mins) / last_week_mins * 100, 1)
    else:
        week_change_pct = 100.0 if this_week_mins > 0 else 0.0

    # ── Daily study mins for bar chart (last 7 days) ──────────────────────────
    DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"]
    daily_study_mins = []
    for i in range(6, -1, -1):
        day = today - timedelta(days=i)
        secs = (
            StudySession.objects.filter(
                user=user, is_active=False, started_at__date=day
            ).aggregate(t=Sum("duration_secs"))["t"] or 0
        )
        daily_study_mins.append({
            "label": DAY_LABELS[day.weekday()],
            "mins":  round(secs / 60, 1),
        })

    # ── Activity breakdown for pie chart ──────────────────────────────────────
    ACTIVITY_COLOURS = {
        "pdf_view":         "#06b6d4",
        "video_watch":      "#8b5cf6",
        "summary_view":     "#10b981",
        "flashcard_review": "#f59e0b",
        "quiz_attempt":     "#ec4899",
    }
    ACTIVITY_LABELS = {
        "pdf_view":         "PDFs",
        "video_watch":      "Videos",
        "summary_view":     "Summaries",
        "flashcard_review": "Flashcards",
        "quiz_attempt":     "Quizzes",
    }
    activity_breakdown = [
        {
            "type":  ACTIVITY_LABELS.get(k, k),
            "count": all_logs.filter(activity_type=k).count(),
            "color": ACTIVITY_COLOURS.get(k, "#94a3b8"),
        }
        for k in ACTIVITY_COLOURS
    ]

    # ── Quiz score trend (last 10 attempts, chronological) ────────────────────
    quiz_logs = (
        all_quizzes
        .annotate(
            score_val=Cast(
                RawSQL("(metadata->>'score')", [], output_field=FloatField()),
                output_field=FloatField(),
            )
        )
        .order_by("-created_at")[:10]
        .values("created_at", "score_val")
    )
    quiz_score_trend = [
        {
            "date":  entry["created_at"].strftime("%b %d"),
            "score": round(entry["score_val"] or 0, 1),
        }
        for entry in reversed(list(quiz_logs))
    ]

    # ── Streak ────────────────────────────────────────────────────────────────
    streak = _compute_streak(user)

    # ── Counts ────────────────────────────────────────────────────────────────
    counts = {
        "pdfs_viewed":     all_logs.filter(activity_type="pdf_view").count(),
        "videos_watched":  all_logs.filter(activity_type="video_watch").count(),
        "summaries_read":  all_logs.filter(activity_type="summary_view").count(),
        "flashcards_done": all_logs.filter(activity_type="flashcard_review").count(),
        "quizzes_taken":   all_quizzes.count(),
    }

    return {
        # Headline
        "total_study_time_mins": total_study_mins,
        "this_week_mins":        this_week_mins,
        "last_week_mins":        last_week_mins,
        "week_change_pct":       week_change_pct,
        "study_streak_days":     streak,
        "avg_quiz_score":        _avg_jsonb_score(all_quizzes),
        # Counts
        **counts,
        # Charts
        "daily_study_mins":      daily_study_mins,      # bar chart
        "activity_breakdown":    activity_breakdown,    # pie chart
        "quiz_score_trend":      quiz_score_trend,      # line chart
    }


def update_daily_snapshot(user) -> None:
    today = timezone.now().date()
    logs  = ActivityLog.objects.filter(user=user, created_at__date=today)

    avg_quiz = _avg_jsonb_score(logs.filter(activity_type="quiz_attempt"))

    counts = {
        "pdfs_viewed":     logs.filter(activity_type="pdf_view").count(),
        "videos_watched":  logs.filter(activity_type="video_watch").count(),
        "summaries_read":  logs.filter(activity_type="summary_view").count(),
        "flashcards_done": logs.filter(activity_type="flashcard_review").count(),
        "quizzes_taken":   logs.filter(activity_type="quiz_attempt").count(),
    }
    day_secs = (
        StudySession.objects.filter(
            user=user, is_active=False, started_at__date=today
        ).aggregate(t=Sum("duration_secs"))["t"] or 0
    )

    PerformanceSnapshot.objects.update_or_create(
        user=user, date=today,
        defaults={
            "study_time_secs": day_secs,
            "avg_quiz_score":  avg_quiz,
            "updated_by":      user.username,
            **counts,
        },
    )


def _compute_streak(user) -> int:
    today  = timezone.now().date()
    streak = 0
    check  = today
    while ActivityLog.objects.filter(user=user, created_at__date=check).exists():
        streak += 1
        check  -= timedelta(days=1)
    return streak