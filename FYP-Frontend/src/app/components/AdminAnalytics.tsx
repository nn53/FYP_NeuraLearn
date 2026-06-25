// src/app/components/ui/AdminAnalytics.tsx
// 100% real data from /api/analytics/admin/dashboard/
// No mock/fallback data — shows empty states when API returns nothing.

import { useState, useEffect } from "react";
import { motion } from "motion/react";
import {
  AreaChart, Area, BarChart, Bar, LineChart, Line,
  PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  ResponsiveContainer,
} from "recharts";
import {
  Users, BookOpen, Brain, TrendingUp, Award,
  Activity, BarChart2, Clock, ChevronUp, ChevronDown, Zap,
} from "lucide-react";
import { useAnalyticsStore } from "../../store/analyticsStore";
import type {
  WeeklySignupItem,
  DailyActivityItem,
  QuizAttemptDailyItem,
  PlatformActivityItem,
  TopQuizStudent,
} from "../../types/analytics";

// ─── Colors ───────────────────────────────────────────────────────────────────
const COLORS = ["#06b6d4", "#a855f7", "#f59e0b", "#10b981", "#f43f5e", "#3b82f6"];

// ─── Data mappers (typed, no fallbacks) ───────────────────────────────────────

function fmtWeek(w: string) {
  try { return new Date(w).toLocaleDateString("en-US", { month: "short", day: "numeric" }); }
  catch { return w; }
}

function fmtType(t: string) {
  return t.replace(/_/g, " ").replace(/\b\w/g, c => c.toUpperCase());
}

function mapSignups(items: WeeklySignupItem[]) {
  return items.map(s => ({ week: fmtWeek(s.week), signups: s.count }));
}

function mapDailyActivity(daily: DailyActivityItem[], quizDaily: QuizAttemptDailyItem[]) {
  const quizMap = new Map(quizDaily.map(q => [q.day, q.count]));
  return daily.map(d => ({
    day:      d.label,
    sessions: d.count,
    quizzes:  quizMap.get(d.date) ?? 0,
  }));
}

function mapBreakdown(items: PlatformActivityItem[]) {
  return items.map(item => ({ type: fmtType(item.activity_type), count: item.count }));
}

function mapPie(items: PlatformActivityItem[]) {
  const total = items.reduce((s, i) => s + i.count, 0);
  if (!total) return [];
  return items.map((item, i) => ({
    name:  fmtType(item.activity_type),
    value: Math.round((item.count / total) * 100),
    color: COLORS[i % COLORS.length],
  }));
}

function mapTopStudents(students: TopQuizStudent[]) {
  return students.slice(0, 5).map(s => ({
    name:    s.user__username,
    score:   Math.round(s.avg_score),
    quizzes: s.attempts,
  }));
}

// ─── Sub-components ───────────────────────────────────────────────────────────

function StatCard({ icon: Icon, label, value, delta, up, color, delay = 0 }: {
  icon: React.ElementType; label: string; value: string;
  delta: string; up: boolean; color: string; delay?: number;
}) {
  return (
    <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay }}
      className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-xl p-6 hover:border-slate-600/60 transition-all">
      <div className="flex items-start justify-between mb-4">
        <div className={`w-11 h-11 rounded-xl flex items-center justify-center ${color}`}>
          <Icon className="w-5 h-5 text-white" />
        </div>
        <div className={`flex items-center gap-1 text-xs font-medium ${up ? "text-emerald-400" : "text-red-400"}`}>
          {up ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          {delta}
        </div>
      </div>
      <p className="text-slate-400 text-sm mb-1">{label}</p>
      <p className="text-slate-100 text-2xl font-bold">{value}</p>
    </motion.div>
  );
}

function ChartTooltip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-slate-900 border border-slate-700/60 rounded-lg p-3 text-xs shadow-xl">
      <p className="text-slate-300 mb-1.5 font-medium">{label}</p>
      {payload.map((p: any) => (
        <div key={p.name} className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
          <span className="text-slate-400 capitalize">{p.name}:</span>
          <span className="text-slate-100 font-semibold">{p.value}</span>
        </div>
      ))}
    </div>
  );
}

function Skeleton({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse rounded-lg bg-slate-700/40 ${className}`} />;
}

function EmptyChart({ label }: { label: string }) {
  return (
    <div className="h-[220px] flex items-center justify-center">
      <p className="text-slate-500 text-sm">{label}</p>
    </div>
  );
}

const RANGES = ["7 days", "30 days", "90 days", "1 year"] as const;
type Range = (typeof RANGES)[number];

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function AdminAnalytics() {
  const [range, setRange] = useState<Range>("30 days");
  const { adminStats, isLoadingAdmin, fetchAdminDashboard } = useAnalyticsStore();

  useEffect(() => { fetchAdminDashboard(); }, [fetchAdminDashboard]);

  // ── Chart data — real only, empty array if missing ────────────────────────
  const signupData     = adminStats?.weekly_signups?.length
    ? mapSignups(adminStats.weekly_signups) : [];

  const activityData   = adminStats?.daily_activity_chart?.length
    ? mapDailyActivity(adminStats.daily_activity_chart, adminStats.quiz_attempts_daily ?? []) : [];

  const breakdownData  = adminStats?.platform_activity_breakdown?.length
    ? mapBreakdown(adminStats.platform_activity_breakdown) : [];

  const pieData        = adminStats?.platform_activity_breakdown?.length
    ? mapPie(adminStats.platform_activity_breakdown) : [];

  const topStudents    = adminStats?.top_students_quiz?.length
    ? mapTopStudents(adminStats.top_students_quiz) : [];

  const mostViewed     = adminStats?.most_viewed_materials?.slice(0, 5) ?? [];

  // ── Stat card values ──────────────────────────────────────────────────────
  const totalStudents  = adminStats?.total_students  != null ? adminStats.total_students.toLocaleString()     : "—";
  const totalQuizzes   = adminStats?.total_quizzes   != null ? adminStats.total_quizzes.toLocaleString()      : "—";
  const activeWeek     = adminStats?.active_users_week != null ? adminStats.active_users_week.toLocaleString() : "—";
  const avgScore       = adminStats?.avg_platform_score != null ? `${adminStats.avg_platform_score.toFixed(1)}%` : "—";
  const newThisWeek    = adminStats?.new_students_week ?? 0;
  const totalMaterials = adminStats?.total_materials != null ? adminStats.total_materials.toLocaleString() : "—";

  return (
    <div className="min-h-screen bg-transparent p-6 md:p-8">

      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -12 }} animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
        <div>
          <h1 className="text-slate-100 text-2xl font-bold flex items-center gap-2">
            <BarChart2 className="w-6 h-6 text-cyan-400" /> Analytics
          </h1>
          <p className="text-slate-400 text-sm mt-0.5">Platform-wide performance overview</p>
        </div>
        <div className="flex gap-1 bg-slate-800/60 border border-slate-700/50 rounded-lg p-1">
          {RANGES.map(r => (
            <button key={r} onClick={() => setRange(r)}
              className={`px-3 py-1.5 rounded-md text-xs transition-all ${
                range === r ? "bg-cyan-500 text-white shadow" : "text-slate-400 hover:text-slate-200"
              }`}>
              {r}
            </button>
          ))}
        </div>
      </motion.div>

      {/* ── Stat Cards ── */}
      {isLoadingAdmin ? (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-32" />)}
        </div>
      ) : (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <StatCard icon={Users}   label="Total Students"   value={totalStudents}  delta={`+${newThisWeek} this week`} up color="bg-gradient-to-br from-cyan-500 to-cyan-600"     delay={0}    />
          <StatCard icon={Brain}   label="Total Quizzes"    value={totalQuizzes}   delta="from DB"                     up color="bg-gradient-to-br from-purple-500 to-purple-600" delay={0.05} />
          <StatCard icon={Zap}     label="Active This Week" value={activeWeek}     delta="last 7 days"                 up color="bg-gradient-to-br from-amber-500 to-amber-600"   delay={0.1}  />
          <StatCard icon={Award}   label="Avg Quiz Score"   value={avgScore}       delta="platform avg"                up color="bg-gradient-to-br from-emerald-500 to-emerald-600" delay={0.15} />
        </div>
      )}

      {/* ── Row 1: User Growth + Weekly Activity ── */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-6">

        {/* Weekly Signups — weekly_signups[] */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
          className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-5">
            <TrendingUp className="w-4 h-4 text-cyan-400" />
            <h2 className="text-slate-100 font-semibold">New User Signups</h2>
          </div>
          {isLoadingAdmin ? <Skeleton className="h-[220px]" /> : signupData.length === 0 ? (
            <EmptyChart label="No signup data yet" />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <AreaChart data={signupData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="ag-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%"  stopColor="#06b6d4" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#06b6d4" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.5} />
                <XAxis dataKey="week"    tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis                   tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Area name="Signups" type="monotone" dataKey="signups" stroke="#06b6d4" strokeWidth={2} fill="url(#ag-grad)" />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </motion.div>

        {/* Daily Activity — daily_activity_chart[] + quiz_attempts_daily[] */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
          className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-5">
            <Activity className="w-4 h-4 text-purple-400" />
            <h2 className="text-slate-100 font-semibold">Daily Activity (Last 30 Days)</h2>
          </div>
          {isLoadingAdmin ? <Skeleton className="h-[220px]" /> : activityData.length === 0 ? (
            <EmptyChart label="No activity data yet" />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={activityData} margin={{ top: 4, right: 4, left: -20, bottom: 0 }} barCategoryGap="30%">
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.5} vertical={false} />
                <XAxis dataKey="day"      tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis                    tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Legend formatter={v => <span className="text-slate-400 text-xs capitalize">{v}</span>} />
                <Bar name="Sessions" dataKey="sessions" fill="#06b6d4" radius={[4,4,0,0]} />
                <Bar name="Quizzes"  dataKey="quizzes"  fill="#a855f7" radius={[4,4,0,0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </motion.div>
      </div>

      {/* ── Row 2: Activity Breakdown + Distribution Pie ── */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-6">

        {/* Activity Breakdown — platform_activity_breakdown[] */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-5">
            <Brain className="w-4 h-4 text-amber-400" />
            <h2 className="text-slate-100 font-semibold">Activity Type Breakdown</h2>
          </div>
          {isLoadingAdmin ? <Skeleton className="h-[220px]" /> : breakdownData.length === 0 ? (
            <EmptyChart label="No activity breakdown yet" />
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={breakdownData} layout="vertical" margin={{ top: 4, right: 24, left: 10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.5} horizontal={false} />
                <XAxis type="number" domain={[0, "auto"]} tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis type="category" dataKey="type" width={120} tick={{ fill: "#94a3b8", fontSize: 10 }} axisLine={false} tickLine={false} />
                <Tooltip content={<ChartTooltip />} />
                <Bar name="Count" dataKey="count" radius={[0,4,4,0]}>
                  {breakdownData.map((_, i) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </motion.div>

        {/* Activity Distribution Pie — platform_activity_breakdown[] normalised */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.35 }}
          className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-5">
            <BookOpen className="w-4 h-4 text-emerald-400" />
            <h2 className="text-slate-100 font-semibold">Activity Distribution</h2>
          </div>
          {isLoadingAdmin ? <Skeleton className="h-[200px]" /> : pieData.length === 0 ? (
            <EmptyChart label="No distribution data yet" />
          ) : (
            <div className="flex items-center gap-6">
              <ResponsiveContainer width="55%" height={200}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={55} outerRadius={80} paddingAngle={3} dataKey="value">
                    {pieData.map(entry => <Cell key={entry.name} fill={entry.color} stroke="transparent" />)}
                  </Pie>
                  <Tooltip
                    content={({ active, payload }) =>
                      active && payload?.length ? (
                        <div className="bg-slate-900 border border-slate-700/60 rounded-lg p-2 text-xs shadow-xl">
                          <span style={{ color: payload[0].payload.color }}>{payload[0].name}: </span>
                          <span className="text-slate-100 font-semibold">{payload[0].value}%</span>
                        </div>
                      ) : null
                    }
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="flex-1 space-y-3">
                {pieData.map(c => (
                  <div key={c.name} className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: c.color }} />
                    <span className="text-slate-300 text-sm flex-1 truncate">{c.name}</span>
                    <span className="text-slate-100 text-sm font-semibold">{c.value}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </motion.div>
      </div>

      {/* ── Row 3: Most Viewed Materials + Top Students ── */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 mb-6">

        {/* Most Viewed Materials — most_viewed_materials[] */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
          className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-6">
            <Clock className="w-4 h-4 text-cyan-400" />
            <h2 className="text-slate-100 font-semibold">Most Viewed Materials</h2>
          </div>
          {isLoadingAdmin ? (
            <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-10" />)}</div>
          ) : mostViewed.length === 0 ? (
            <div className="py-8 text-center text-slate-500 text-sm">No material views recorded yet</div>
          ) : (
            <div className="space-y-3">
              {mostViewed.map((m, i) => (
                <div key={m.content_id} className="flex items-center gap-3">
                  <span className="text-xs text-slate-500 w-4 text-right">{i + 1}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-slate-300 text-sm truncate">{m.content_title || `Material #${m.content_id}`}</p>
                    <div className="mt-1 h-1.5 bg-slate-700 rounded-full overflow-hidden">
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${Math.min(100, (m.views / (mostViewed[0]?.views || 1)) * 100)}%` }}
                        transition={{ duration: 0.8, delay: 0.4 + i * 0.05 }}
                        className="h-full rounded-full"
                        style={{ background: COLORS[i % COLORS.length] }}
                      />
                    </div>
                  </div>
                  <span className="text-slate-400 text-xs flex-shrink-0">{m.views} views</span>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Top Students — top_students_quiz[] */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}
          className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-xl p-6">
          <div className="flex items-center gap-2 mb-5">
            <Award className="w-4 h-4 text-amber-400" />
            <h2 className="text-slate-100 font-semibold">Top Quiz Students</h2>
          </div>
          {isLoadingAdmin ? (
            <div className="space-y-3">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-14" />)}</div>
          ) : topStudents.length === 0 ? (
            <div className="py-8 text-center text-slate-500 text-sm">No quiz attempts yet</div>
          ) : (
            <div className="space-y-3">
              {topStudents.map((s, i) => (
                <motion.div key={s.name}
                  initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 + i * 0.06 }}
                  className="flex items-center gap-3 p-3 rounded-lg bg-slate-900/40 border border-slate-700/30 hover:border-slate-600/50 transition-all">
                  <div className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                    i === 0 ? "bg-amber-500/20 text-amber-400 border border-amber-500/30"
                    : i === 1 ? "bg-slate-400/20 text-slate-300 border border-slate-500/30"
                    : i === 2 ? "bg-orange-500/20 text-orange-400 border border-orange-500/30"
                    : "bg-slate-700/60 text-slate-400"
                  }`}>{i + 1}</div>
                  <div className="flex-1 min-w-0">
                    <p className="text-slate-200 text-sm font-medium truncate">{s.name}</p>
                    <p className="text-slate-500 text-xs">{s.quizzes} attempt{s.quizzes !== 1 ? "s" : ""}</p>
                  </div>
                  <div className="text-right flex-shrink-0">
                    <p className="text-cyan-400 font-bold text-sm">{s.score}%</p>
                    <div className="w-16 h-1.5 bg-slate-700 rounded-full overflow-hidden mt-1">
                      <motion.div
                        initial={{ width: 0 }} animate={{ width: `${s.score}%` }}
                        transition={{ duration: 0.8, delay: 0.5 + i * 0.06 }}
                        className="h-full rounded-full bg-gradient-to-r from-cyan-500 to-purple-500"
                      />
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      </div>

      {/* ── Row 4: Signup Trend Line ── */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}
        className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-xl p-6 mb-6">
        <div className="flex items-center gap-2 mb-5">
          <TrendingUp className="w-4 h-4 text-purple-400" />
          <h2 className="text-slate-100 font-semibold">Signup Trend</h2>
        </div>
        {isLoadingAdmin ? <Skeleton className="h-[220px]" /> : signupData.length === 0 ? (
          <EmptyChart label="No signup trend data yet" />
        ) : (
          <ResponsiveContainer width="100%" height={220}>
            <LineChart data={signupData} margin={{ top: 4, right: 16, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" strokeOpacity={0.5} />
              <XAxis dataKey="week" tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={false} tickLine={false} />
              <YAxis                tick={{ fill: "#94a3b8", fontSize: 11 }} axisLine={false} tickLine={false} />
              <Tooltip content={<ChartTooltip />} />
              <Line name="Signups" type="monotone" dataKey="signups"
                stroke="#a855f7" strokeWidth={2.5}
                dot={{ r: 4, fill: "#a855f7", strokeWidth: 0 }} activeDot={{ r: 6 }} />
            </LineChart>
          </ResponsiveContainer>
        )}
      </motion.div>

      {/* ── Row 5: Platform Summary Cards ── */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.55 }}
        className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { icon: Users,    label: "Total Students",    value: totalStudents,  color: "text-cyan-400"    },
          { icon: Brain,    label: "Total Quizzes",     value: totalQuizzes,   color: "text-purple-400"  },
          { icon: BookOpen, label: "Total Materials",   value: totalMaterials, color: "text-emerald-400" },
          { icon: Zap,      label: "Active This Week",  value: activeWeek,     color: "text-amber-400"   },
        ].map(({ icon: Icon, label, value, color }) => (
          <div key={label} className="bg-slate-800/50 border border-slate-700/50 rounded-xl px-4 py-4">
            <div className="flex items-center gap-2 mb-1">
              <Icon className={`w-4 h-4 ${color}`} />
              <span className="text-slate-400 text-xs">{label}</span>
            </div>
            <p className={`text-2xl font-bold ${color}`}>{value}</p>
          </div>
        ))}
      </motion.div>
    </div>
  );
}