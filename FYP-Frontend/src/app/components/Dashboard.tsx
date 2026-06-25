// src/app/components/Dashboard.tsx
import { useEffect } from "react";
import { motion } from "motion/react";
import {
  BookOpen,
  TrendingUp,
  Clock,
  Award,
  Target,
  Zap,
  Loader2,
  Flame,
} from "lucide-react";
import { toast } from "sonner";
import { useAnalyticsStore } from "../../store/analyticsStore";
import { useStudySession } from "./../hooks/useStudySession";

interface DashboardProps {
  user: any;
}

// Difficulty badge helper
function DifficultyBadge({ level }: { level: string }) {
  const map: Record<string, string> = {
    Beginner:
      "bg-green-100 dark:bg-green-500/20 text-green-600 dark:text-green-400",
    Intermediate:
      "bg-cyan-100 dark:bg-cyan-500/20 text-cyan-600 dark:text-cyan-400",
    Advanced:
      "bg-purple-100 dark:bg-purple-500/20 text-purple-600 dark:text-purple-400",
  };
  return (
    <span
      className={`px-2 py-1 rounded text-xs font-medium ${map[level] ?? map.Intermediate}`}
    >
      {level}
    </span>
  );
}

// Format activity_type from backend to readable label
function formatActivityType(type: string): string {
  return (
    {
      pdf_view: "PDF Viewed",
      video_watch: "Video Watched",
      summary_view: "Summary Viewed",
      flashcard_review: "Flashcards Studied",
      quiz_attempt: "Quiz Taken",
      chat_message: "Chatbot Used",
      content_save: "Content Saved",
    }[type] ?? type
  );
}

function timeAgo(dateStr: string): string {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hour${hrs !== 1 ? "s" : ""} ago`;
  const days = Math.floor(hrs / 24);
  if (days === 1) return "Yesterday";
  return `${days} days ago`;
}

export default function Dashboard({ user }: DashboardProps) {
  // ✅ Track study session while dashboard is open
  useStudySession();

  const {
    studentStats: stats,
    activities,
    isLoadingStudent: isLoadingStats,
    isLoadingActivities,
    error,
    fetchStudentDashboard,
    fetchActivities,
    clearError,
  } = useAnalyticsStore();

  useEffect(() => {
    fetchStudentDashboard();
    fetchActivities(undefined, 7);
  }, [fetchStudentDashboard, fetchActivities]);

  useEffect(() => {
    if (error) {
      toast.error(error);
      clearError();
    }
  }, [error, clearError]);

  // ── Stat cards from real data ──────────────────────────────────
  const statCards = stats
    ? [
        {
          icon: BookOpen,
          label: "Materials Viewed",
          value: String(
            stats.pdfs_viewed + stats.videos_watched + stats.summaries_read,
          ),
          color: "cyan",
        },
        {
          icon: TrendingUp,
          label: "Learning Streak",
          value: `${stats.study_streak_days} days`,
          color: "purple",
        },
        {
          icon: Clock,
          label: "Study Time",
          value: `${Math.round(stats.total_study_time_mins)} min`,
          color: "pink",
        },
        {
          icon: Award,
          label: "Avg Quiz Score",
          value: `${stats.avg_quiz_score}%`,
          color: "amber",
        },
      ]
    : [];

  // ── Static recommendations (can be replaced with real API later) ──
  const recommendations = [
    {
      title: "Introduction to Neural Networks",
      duration: "45 min",
      difficulty: "Intermediate",
    },
    {
      title: "Advanced Calculus Techniques",
      duration: "32 min",
      difficulty: "Advanced",
    },
    {
      title: "Organic Chemistry Basics",
      duration: "28 min",
      difficulty: "Beginner",
    },
  ];

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950">
      <div className="p-6 md:p-8 lg:p-10 max-w-[1600px] mx-auto">
        {/* ── Header ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <h1 className="text-3xl font-semibold text-slate-900 dark:text-slate-100 mb-2">
            Welcome back, {user?.username || user?.name || "Student"}!
          </h1>
          <p className="text-slate-600 dark:text-slate-400">
            Here's your learning progress today
          </p>
        </motion.div>

        {/* ── Stat cards ── */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
          {isLoadingStats
            ? Array.from({ length: 4 }).map((_, i) => (
                <div
                  key={i}
                  className="bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 rounded-2xl p-6 space-y-4 animate-pulse"
                >
                  <div className="flex justify-between">
                    <div className="w-12 h-12 bg-slate-200 dark:bg-slate-700 rounded-xl" />
                    <div className="w-5 h-5 bg-slate-100 dark:bg-slate-700/50 rounded" />
                  </div>
                  <div className="w-20 h-7 bg-slate-200 dark:bg-slate-700 rounded" />
                  <div className="w-24 h-3 bg-slate-100 dark:bg-slate-700/50 rounded" />
                </div>
              ))
            : statCards.map((stat, index) => (
                <motion.div
                  key={stat.label}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: index * 0.1 }}
                  whileHover={{
                    y: -4,
                    transition: { duration: 0.2, ease: "easeOut" },
                  }}
                  className="group relative bg-white dark:bg-slate-800/50 backdrop-blur-xl rounded-2xl p-6 border border-slate-200 dark:border-slate-700/50 shadow-[0_2px_8px_rgba(0,0,0,0.04)] hover:shadow-[0_8px_24px_rgba(0,0,0,0.08)] dark:shadow-none transition-all duration-300 overflow-hidden"
                >
                  <div
                    className={`absolute inset-0 bg-gradient-to-br opacity-0 group-hover:opacity-100 transition-opacity duration-500 ${
                      stat.color === "cyan"
                        ? "from-cyan-50/80 via-transparent to-transparent dark:from-cyan-500/5"
                        : stat.color === "purple"
                          ? "from-purple-50/80 via-transparent to-transparent dark:from-purple-500/5"
                          : stat.color === "pink"
                            ? "from-pink-50/80 via-transparent to-transparent dark:from-pink-500/5"
                            : "from-amber-50/80 via-transparent to-transparent dark:from-amber-500/5"
                    }`}
                  />

                  <div className="relative z-10">
                    <div className="flex items-center justify-between mb-4">
                      <div
                        className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-300 ${
                          stat.color === "cyan"
                            ? "bg-cyan-100 dark:bg-cyan-500/20 text-cyan-600 dark:text-cyan-400 group-hover:bg-cyan-200 dark:group-hover:bg-cyan-500/30"
                            : stat.color === "purple"
                              ? "bg-purple-100 dark:bg-purple-500/20 text-purple-600 dark:text-purple-400 group-hover:bg-purple-200 dark:group-hover:bg-purple-500/30"
                              : stat.color === "pink"
                                ? "bg-pink-100 dark:bg-pink-500/20 text-pink-600 dark:text-pink-400 group-hover:bg-pink-200 dark:group-hover:bg-pink-500/30"
                                : "bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 group-hover:bg-amber-200 dark:group-hover:bg-amber-500/30"
                        }`}
                      >
                        <stat.icon className="w-6 h-6" />
                      </div>
                      <motion.div
                        initial={{ scale: 0 }}
                        animate={{ scale: 1 }}
                        transition={{
                          delay: 0.5 + index * 0.1,
                          type: "spring",
                        }}
                      >
                        <Zap
                          className={`w-5 h-5 opacity-40 ${
                            stat.color === "cyan"
                              ? "text-cyan-500"
                              : stat.color === "purple"
                                ? "text-purple-500"
                                : stat.color === "pink"
                                  ? "text-pink-500"
                                  : "text-amber-500"
                          }`}
                        />
                      </motion.div>
                    </div>
                    <h3 className="text-2xl font-semibold text-slate-900 dark:text-slate-100 mb-1">
                      {stat.value}
                    </h3>
                    <p className="text-sm text-slate-600 dark:text-slate-400">
                      {stat.label}
                    </p>
                  </div>
                </motion.div>
              ))}
        </div>

        {/* ── Streak banner (only when streak ≥ 3) ── */}
        {stats && stats.study_streak_days >= 3 && (
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 flex items-center gap-3 p-4 bg-amber-50 dark:bg-amber-500/10 border border-amber-200 dark:border-amber-500/20 rounded-xl text-amber-700 dark:text-amber-300"
          >
            <Flame className="w-5 h-5 text-amber-500 flex-shrink-0" />
            <span className="text-sm font-medium">
              🔥 You're on a{" "}
              <span className="font-bold">{stats.study_streak_days}-day</span>{" "}
              study streak — keep it going!
            </span>
          </motion.div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* ── Recent Activity (from API) ── */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.4 }}
            className="lg:col-span-2 bg-white dark:bg-slate-800/50 backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-xl p-6 shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none"
          >
            <div className="flex items-center gap-2 mb-6">
              <Clock className="w-5 h-5 text-cyan-500 dark:text-cyan-400" />
              <h2 className="text-slate-900 dark:text-slate-100">
                Recent Activity
              </h2>
              {stats && (
                <span className="ml-auto text-xs text-slate-400">
                  {stats.total_activities} total activities
                </span>
              )}
            </div>

            {isLoadingActivities ? (
              <div className="space-y-3">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-4 p-4 rounded-lg bg-slate-50 dark:bg-slate-900/50 animate-pulse"
                  >
                    <div className="w-2 h-2 rounded-full bg-slate-200 dark:bg-slate-700 flex-shrink-0" />
                    <div className="flex-1 space-y-2">
                      <div className="h-4 w-3/4 bg-slate-200 dark:bg-slate-700 rounded" />
                      <div className="h-3 w-1/3 bg-slate-100 dark:bg-slate-700/50 rounded" />
                    </div>
                    <div className="w-16 h-3 bg-slate-100 dark:bg-slate-700/50 rounded" />
                  </div>
                ))}
              </div>
            ) : activities.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-center text-slate-400">
                <BookOpen className="w-10 h-10 mb-3 opacity-30" />
                <p className="text-sm">
                  No activity yet — start studying to see your history here!
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {activities.slice(0, 6).map((activity, index) => (
                  <motion.div
                    key={activity.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: 0.5 + index * 0.08 }}
                    whileHover={{ x: 4 }}
                    className="flex items-start gap-4 p-4 rounded-lg bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/30 hover:border-cyan-400 dark:hover:border-cyan-500/30 transition-all cursor-pointer"
                  >
                    <div className="w-2 h-2 rounded-full bg-cyan-500 dark:bg-cyan-400 mt-2 flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <h3 className="text-slate-900 dark:text-slate-200 mb-0.5 text-sm font-medium truncate">
                        {activity.content_title ||
                          formatActivityType(activity.activity_type)}
                      </h3>
                      <div className="flex items-center gap-2 text-slate-500 dark:text-slate-500 text-xs">
                        <span>
                          {formatActivityType(activity.activity_type)}
                        </span>
                        {activity.duration_secs > 0 && (
                          <>
                            <span>·</span>
                            <span>
                              {Math.round(activity.duration_secs / 60)} min
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                    <span className="text-slate-400 dark:text-slate-500 text-xs flex-shrink-0">
                      {timeAgo(activity.created_at)}
                    </span>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>

          {/* ── Recommendations (static for now) ── */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.5 }}
            className="bg-white dark:bg-slate-800/50 backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-xl p-6 shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none"
          >
            <div className="flex items-center gap-2 mb-6">
              <Target className="w-5 h-5 text-purple-500 dark:text-purple-400" />
              <h2 className="text-slate-900 dark:text-slate-100">
                Recommended for You
              </h2>
            </div>
            <div className="space-y-4">
              {recommendations.map((rec, index) => (
                <motion.div
                  key={index}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.6 + index * 0.1 }}
                  whileHover={{ scale: 1.02 }}
                  className="p-4 rounded-lg bg-gradient-to-br from-slate-50 to-slate-100 dark:from-slate-900/50 dark:to-slate-800/50 border border-slate-200 dark:border-slate-700/30 hover:border-purple-400 dark:hover:border-purple-500/30 transition-all cursor-pointer shadow-sm hover:shadow-md dark:shadow-none"
                >
                  <h3 className="text-slate-900 dark:text-slate-200 mb-3 text-sm font-medium">
                    {rec.title}
                  </h3>
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-500 dark:text-slate-400">
                      {rec.duration}
                    </span>
                    <DifficultyBadge level={rec.difficulty} />
                  </div>
                </motion.div>
              ))}
            </div>
          </motion.div>
        </div>

        {/* ── Content breakdown mini-row ── */}
        {stats && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
            className="mt-6 grid grid-cols-2 md:grid-cols-5 gap-3"
          >
            {[
              {
                label: "PDFs Viewed",
                value: stats.pdfs_viewed,
                color: "text-cyan-500",
              },
              {
                label: "Videos",
                value: stats.videos_watched,
                color: "text-purple-500",
              },
              {
                label: "Summaries",
                value: stats.summaries_read,
                color: "text-green-500",
              },
              {
                label: "Flashcards",
                value: stats.flashcards_done,
                color: "text-amber-500",
              },
              {
                label: "Quizzes",
                value: stats.quizzes_taken,
                color: "text-pink-500",
              },
            ].map((item) => (
              <div
                key={item.label}
                className="bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 rounded-xl p-4 text-center"
              >
                <p className={`text-2xl font-bold ${item.color}`}>
                  {item.value}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {item.label}
                </p>
              </div>
            ))}
          </motion.div>
        )}
      </div>
    </div>
  );
}
