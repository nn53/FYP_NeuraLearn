// src/app/types/analytics.ts

// ─────────────────────────────────────────────────────────────────────────────
// Shared primitives
// ─────────────────────────────────────────────────────────────────────────────
export interface DailyStudyMin {
  date:  string;
  label: string;
  mins:  number;
}

export interface ActivityBreakdownItem {
  type:  string;
  count: number;
  color: string;
}

export interface QuizScoreTrendItem {
  date:  string;
  score: number;
  quiz?: string;
}

export interface ChatbotDailyItem {
  date:  string;
  label: string;
  msgs:  number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Student — GET /api/analytics/student/dashboard/
// ─────────────────────────────────────────────────────────────────────────────
export interface StudentDashboardStats {
  total_study_time_mins: number;
  study_streak_days:     number;
  total_activities:      number;
  avg_quiz_score:        number;
  best_quiz_score:       number;
  quizzes_taken:         number;
  pdfs_viewed:           number;
  videos_watched:        number;
  summaries_read:        number;
  flashcards_done:       number;
  chatbot_messages:      number;
  daily_study_mins:      DailyStudyMin[];
  activity_breakdown:    ActivityBreakdownItem[];
  quiz_score_trend:      QuizScoreTrendItem[];
  chatbot_daily:         ChatbotDailyItem[];
  this_week_mins:        number;
  last_week_mins:        number;
  week_change_pct:       number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Student — GET /api/analytics/student/quiz-performance/
// ─────────────────────────────────────────────────────────────────────────────
export interface QuizAttemptRecord {
  id:           number;
  score:        number;
  attempted_at: string;
  quiz__title:  string;
}

export interface PerQuizStat {
  quiz__title: string;
  avg:         number;
  attempts:    number;
}

export interface QuizPerformanceData {
  attempts:       QuizAttemptRecord[];
  per_quiz:       PerQuizStat[];
  avg_score:      number;
  total_attempts: number;
}

// ─────────────────────────────────────────────────────────────────────────────
// Admin — GET /api/analytics/admin/dashboard/
// ─────────────────────────────────────────────────────────────────────────────
export interface AdminDashboardStats {
  total_students:     number;
  total_admins:       number;
  total_materials:    number;
  total_quizzes:      number;
  active_users_week:  number;
  new_students_week:  number;
  avg_platform_score: number;
  daily_activity_chart:         DailyActivityItem[];
  platform_activity_breakdown:  PlatformActivityItem[];
  quiz_attempts_daily:          QuizAttemptDailyItem[];
  weekly_signups:               WeeklySignupItem[];
  top_students_study:           TopStudyStudent[];
  top_students_quiz:            TopQuizStudent[];
  most_viewed_materials:        MostViewedMaterial[];
}

export interface DailyActivityItem  { date: string; label: string; count: number }
export interface PlatformActivityItem { activity_type: string; count: number }
export interface QuizAttemptDailyItem { day: string; count: number; avg_score: number }
export interface WeeklySignupItem     { week: string; count: number }
export interface TopStudyStudent      { user__username: string; user__email: string; total_mins: number }
export interface TopQuizStudent       { user__username: string; user__email: string; avg_score: number; attempts: number }
export interface MostViewedMaterial   { content_title: string; content_id: number; views: number }

// ─────────────────────────────────────────────────────────────────────────────
// Admin — GET /api/analytics/admin/students/
// ─────────────────────────────────────────────────────────────────────────────
export interface StudentListItem {
  id:              number;
  username:        string;
  email:           string;
  study_time_mins: number;
  avg_quiz_score:  number;
  quiz_count:      number;
  activity_count:  number;
  date_joined:     string;
}

export interface StudentListResponse {
  count:    number;
  students: StudentListItem[];
}

// ─────────────────────────────────────────────────────────────────────────────
// Shared
// ─────────────────────────────────────────────────────────────────────────────
export interface ActivityLog {
  id:            number;
  activity_type: string;
  content_id:    number | null;
  content_title: string;
  duration_secs: number;
  metadata:      Record<string, unknown>;
  created_at:    string;
  created_by:    string;
  updated_at:    string;
  updated_by:    string;
}

export interface LogActivityPayload {
  activity_type:  string;
  content_id?:    number;
  content_title?: string;
  duration_secs?: number;
  metadata?:      Record<string, unknown>;
}

export interface StudySession {
  id:            number;
  started_at:    string;
  ended_at:      string | null;
  duration_secs: number;
  duration_mins: number;
  is_active:     boolean;
}

export interface PerformanceSnapshot {
  id:                 number;
  date:               string;
  study_time_secs:    number;
  study_time_mins:    number;
  pdfs_viewed:        number;
  videos_watched:     number;
  summaries_read:     number;
  flashcards_done:    number;
  quizzes_taken:      number;
  avg_quiz_score:     number;
  flashcard_accuracy: number;
  created_at:         string;
  updated_at:         string;
}

// Backward-compat alias so existing imports don't break
export type DashboardStats = StudentDashboardStats;