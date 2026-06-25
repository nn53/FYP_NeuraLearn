// src/app/components/Analytics.tsx
import { useEffect } from "react";
import { motion } from "motion/react";
import {
  LineChart,
  Line,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import {
  TrendingUp,
  Clock,
  BookOpen,
  Award,
  Target,
  Zap,
  Loader2,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { toast } from "sonner";
import { useAnalyticsStore } from "../../store/analyticsStore";
import { useStudySession } from "../hooks/useStudySession";

const tooltipStyle = {
  backgroundColor: "#1e293b",
  border: "1px solid #334155",
  borderRadius: "8px",
  color: "#e2e8f0",
};

// ── Chart sub-components (isolated React subtrees — same pattern you already use) ──

function WeeklyBarChart({ data }: { data: { label: string; mins: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={250}>
      <BarChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
        <XAxis dataKey="label" stroke="#94a3b8" />
        <YAxis stroke="#94a3b8" unit=" min" />
        <Tooltip
          contentStyle={tooltipStyle}
          formatter={(v: number) => [`${v} min`, "Study Time"]}
        />
        <Legend />
        <Bar
          dataKey="mins"
          fill="#06b6d4"
          radius={[8, 8, 0, 0]}
          name="Study Time (min)"
          isAnimationActive={false}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}

function ActivityPieChart({
  data,
}: {
  data: { type: string; count: number; color: string }[];
}) {
  return (
    <ResponsiveContainer width="100%" height={250}>
      <PieChart>
        <Pie
          data={data}
          cx="50%"
          cy="50%"
          labelLine={false}
          label={({ name, percent }: any) =>
            `${name} ${(percent * 100).toFixed(0)}%`
          }
          outerRadius={80}
          dataKey="count"
          nameKey="type"
          isAnimationActive={false}
        >
          {data.map((entry, index) => (
            <Cell key={`cell-${index}`} fill={entry.color} />
          ))}
        </Pie>
        <Tooltip contentStyle={tooltipStyle} />
      </PieChart>
    </ResponsiveContainer>
  );
}

function QuizTrendLineChart({
  data,
}: {
  data: { date: string; score: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height={300}>
      <LineChart data={data}>
        <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
        <XAxis dataKey="date" stroke="#94a3b8" />
        <YAxis stroke="#94a3b8" domain={[0, 100]} unit="%" />
        <Tooltip
          contentStyle={tooltipStyle}
          formatter={(v: number) => [`${v}%`, "Quiz Score"]}
        />
        <Legend />
        <Line
          type="monotone"
          dataKey="score"
          stroke="#ec4899"
          strokeWidth={3}
          dot={{ fill: "#ec4899", r: 6 }}
          activeDot={{ r: 8 }}
          name="Quiz Score"
          isAnimationActive={false}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}

// ── Skeleton card ─────────────────────────────────────────────────────────────
function SkeletonCard() {
  return (
    <div className="bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 rounded-xl p-6 space-y-3 animate-pulse">
      <div className="flex justify-between">
        <div className="w-10 h-10 bg-slate-200 dark:bg-slate-700 rounded-xl" />
        <div className="w-12 h-4 bg-slate-200 dark:bg-slate-700 rounded" />
      </div>
      <div className="w-20 h-7 bg-slate-200 dark:bg-slate-700 rounded" />
      <div className="w-16 h-3 bg-slate-100 dark:bg-slate-700/50 rounded" />
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function Analytics() {
  // ✅ Track study session automatically while this page is open
  useStudySession();

  const {
    studentStats: stats,
    isLoadingStudent: isLoadingStats,
    error,
    fetchStudentDashboard,
    clearError,
  } = useAnalyticsStore();

  useEffect(() => {
    fetchStudentDashboard();
  }, [fetchStudentDashboard]);

  useEffect(() => {
    if (error) {
      toast.error(error);
      clearError();
    }
  }, [error, clearError]);

  // ── Stat cards derived from real data ─────────────────────────
  const statCards = stats
    ? [
        {
          icon: Clock,
          label: "Study Time",
          value: `${Math.round(stats.total_study_time_mins)} min`,
          change: stats.week_change_pct,
          color: "cyan",
        },
        {
          icon: BookOpen,
          label: "Materials",
          value: String(
            stats.pdfs_viewed + stats.videos_watched + stats.summaries_read,
          ),
          change: null,
          color: "purple",
        },
        {
          icon: Award,
          label: "Avg Quiz Score",
          value: `${stats.avg_quiz_score}%`,
          change: null,
          color: "pink",
        },
        {
          icon: Target,
          label: "Study Streak",
          value: `${stats.study_streak_days} days`,
          change: null,
          color: "amber",
        },
      ]
    : [];

  return (
    <div className="p-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <h1 className="text-3xl font-semibold text-slate-900 dark:text-slate-100 mb-2">
          Learning Analytics
        </h1>
        <p className="text-slate-600 dark:text-slate-400">
          Track your progress and insights
        </p>
      </motion.div>

      {/* ── Stat cards ── */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {isLoadingStats
          ? Array.from({ length: 4 }).map((_, i) => <SkeletonCard key={i} />)
          : statCards.map((stat, index) => (
              <motion.div
                key={stat.label}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.1 }}
                whileHover={{ y: -4 }}
                className={`bg-white dark:bg-slate-800/50 backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-xl p-6 shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none relative overflow-hidden group`}
              >
                <div
                  className={`absolute inset-0 bg-gradient-to-br from-${stat.color}-500/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity`}
                />
                <div className="relative">
                  <div className="flex items-center justify-between mb-4">
                    <stat.icon className={`w-8 h-8 text-${stat.color}-400`} />
                    {/* Week-over-week change badge — only on study time */}
                    {stat.change !== null && (
                      <span
                        className={`flex items-center gap-1 text-sm font-medium ${
                          stat.change >= 0
                            ? "text-green-500 dark:text-green-400"
                            : "text-red-400"
                        }`}
                      >
                        {stat.change >= 0 ? (
                          <ArrowUp className="w-3.5 h-3.5" />
                        ) : (
                          <ArrowDown className="w-3.5 h-3.5" />
                        )}
                        {Math.abs(stat.change)}%
                      </span>
                    )}
                  </div>
                  <div className="text-2xl font-semibold text-slate-900 dark:text-slate-100 mb-1">
                    {stat.value}
                  </div>
                  <p className="text-slate-500 dark:text-slate-400 text-sm">
                    {stat.label}
                  </p>
                </div>
              </motion.div>
            ))}
      </div>

      {/* ── Charts ── */}
      {isLoadingStats ? (
        <div className="flex items-center justify-center py-24 gap-3 text-slate-400">
          <Loader2 className="w-6 h-6 animate-spin" />
          <span className="text-sm">Loading your analytics…</span>
        </div>
      ) : stats ? (
        <>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* Weekly Study Time */}
            <motion.div
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.4 }}
              className="bg-white dark:bg-slate-800/50 backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-xl p-6 shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none"
            >
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-2">
                  <Zap className="w-5 h-5 text-cyan-400" />
                  <h2 className="text-slate-900 dark:text-slate-100">
                    Daily Study Time
                  </h2>
                </div>
                <div className="text-right">
                  <p className="text-xs text-slate-400">This week</p>
                  <p className="text-sm font-semibold text-cyan-500">
                    {stats.this_week_mins} min
                  </p>
                </div>
              </div>
              <WeeklyBarChart data={stats.daily_study_mins} />
            </motion.div>

            {/* Activity breakdown pie */}
            <motion.div
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 }}
              className="bg-white dark:bg-slate-800/50 backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-xl p-6 shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none"
            >
              <div className="flex items-center gap-2 mb-6">
                <BookOpen className="w-5 h-5 text-purple-400" />
                <h2 className="text-slate-900 dark:text-slate-100">
                  Activity Breakdown
                </h2>
              </div>
              {stats.activity_breakdown.every((a) => a.count === 0) ? (
                <div className="flex flex-col items-center justify-center h-[250px] text-slate-400 text-sm">
                  <BookOpen className="w-10 h-10 mb-3 opacity-30" />
                  No activity yet — start studying!
                </div>
              ) : (
                <ActivityPieChart
                  data={stats.activity_breakdown.filter((a) => a.count > 0)}
                />
              )}
            </motion.div>
          </div>

          {/* Quiz score trend */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="bg-white dark:bg-slate-800/50 backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-xl p-6 shadow-[0_2px_8px_rgba(0,0,0,0.04)] dark:shadow-none mb-6"
          >
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-5 h-5 text-pink-400" />
                <h2 className="text-slate-900 dark:text-slate-100">
                  Quiz Score Trend
                </h2>
              </div>
              <span className="text-sm text-slate-500 dark:text-slate-400">
                Last {stats.quiz_score_trend.length} attempts
              </span>
            </div>
            {stats.quiz_score_trend.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-[300px] text-slate-400 text-sm">
                <Award className="w-10 h-10 mb-3 opacity-30" />
                No quizzes taken yet
              </div>
            ) : (
              <QuizTrendLineChart data={stats.quiz_score_trend} />
            )}
          </motion.div>

          {/* ── Insights row (3 cards) ── */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.7 }}
            className="grid grid-cols-1 md:grid-cols-3 gap-6"
          >
            {/* Study time comparison */}
            <div className="bg-gradient-to-br from-cyan-500/10 to-cyan-500/5 border border-cyan-500/30 rounded-xl p-6">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 bg-cyan-500/20 rounded-lg flex items-center justify-center">
                  <Clock className="w-5 h-5 text-cyan-400" />
                </div>
                <h3 className="text-slate-900 dark:text-slate-100">
                  Week vs Last
                </h3>
              </div>
              <p className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-1">
                {stats.this_week_mins} min
              </p>
              <p className="text-slate-500 dark:text-slate-400 text-sm">
                vs {stats.last_week_mins} min last week{" "}
                <span
                  className={
                    stats.week_change_pct >= 0
                      ? "text-green-500"
                      : "text-red-400"
                  }
                >
                  ({stats.week_change_pct >= 0 ? "+" : ""}
                  {stats.week_change_pct}%)
                </span>
              </p>
            </div>

            {/* Streak */}
            <div className="bg-gradient-to-br from-purple-500/10 to-purple-500/5 border border-purple-500/30 rounded-xl p-6">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 bg-purple-500/20 rounded-lg flex items-center justify-center">
                  <Zap className="w-5 h-5 text-purple-400" />
                </div>
                <h3 className="text-slate-900 dark:text-slate-100">
                  Study Streak
                </h3>
              </div>
              <p className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-1">
                {stats.study_streak_days} days
              </p>
              <p className="text-slate-500 dark:text-slate-400 text-sm">
                {stats.study_streak_days === 0
                  ? "Study today to start your streak!"
                  : stats.study_streak_days >= 7
                    ? "🔥 Amazing — 7+ day streak!"
                    : "Keep it up! Build that habit."}
              </p>
            </div>

            {/* Quiz average */}
            <div className="bg-gradient-to-br from-pink-500/10 to-pink-500/5 border border-pink-500/30 rounded-xl p-6">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 bg-pink-500/20 rounded-lg flex items-center justify-center">
                  <Award className="w-5 h-5 text-pink-400" />
                </div>
                <h3 className="text-slate-900 dark:text-slate-100">
                  Quiz Average
                </h3>
              </div>
              <p className="text-2xl font-bold text-slate-800 dark:text-slate-100 mb-1">
                {stats.avg_quiz_score}%
              </p>
              <p className="text-slate-500 dark:text-slate-400 text-sm">
                {stats.quizzes_taken} quiz
                {stats.quizzes_taken !== 1 ? "zes" : ""} taken ·{" "}
                {stats.avg_quiz_score >= 85
                  ? "🌟 Excellent performance"
                  : stats.avg_quiz_score >= 70
                    ? "Good — keep practicing"
                    : "Review your weak topics"}
              </p>
            </div>
          </motion.div>
        </>
      ) : null}
    </div>
  );
}
