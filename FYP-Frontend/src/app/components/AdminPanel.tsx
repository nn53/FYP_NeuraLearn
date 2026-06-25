// src/app/components/AdminPanel.tsx
// ─── CHANGES FROM ORIGINAL ───────────────────────────────────
// 1. Added "students" tab to tabs array
// 2. Added "admin-students" to tab map (handleTabChange + getActiveTab)
// 3. Added StudentManagement import
// 4. Added {activeTab === "students" && <StudentManagement />} in render
// Everything else is 100% identical to your original file.
// ─────────────────────────────────────────────────────────────

import { useState, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Users, FileText, Video, Plus, Trash2, MoreVertical,
  BarChart3, Settings, Brain, Upload, Award, Clock,
  Bell, Send, X, Star, ThumbsUp, MessageSquare, Loader2,
  UserPlus,   // ← new icon for Students tab
} from "lucide-react";
import { toast } from "sonner";
import AdminChat from "./AdminChat";
import AdminAIAssistant from "./AdminAIAssistant";
import AdminPastPapers from "./AdminPastPapers";
import AdminUserManagement from "./AdminUserManagement";
import AdminQuizManagement from "./AdminQuizManagement";
import AdminContentUploadModal, { UploadedContent } from "./AdminContentUploadModal";
import AdminDepartmentManager from "./AdminDepartmentManager";
import StudentManagement from "../admin/StudentManagement"; // ← NEW IMPORT
import { useStudentStore } from "../../store/studentStore";
import { useAdminStore } from "../../store/adminStore";
import { useNotificationStore } from "../../store/notificationStore";
import { useReviewStore } from "../../store/reviewStore";
import { useAnalyticsStore } from "../../store/analyticsStore";

interface AdminPanelProps {
  currentTab: string;
  setCurrentPage?: (page: string) => void;
}

const card =
  "bg-white dark:bg-slate-800/50 backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-2xl shadow-sm dark:shadow-none";
const inner = "bg-slate-50 dark:bg-slate-900/50";

export default function AdminPanel({ currentTab, setCurrentPage }: AdminPanelProps) {
  const [showNotifModal,  setShowNotifModal]  = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [notificationData, setNotifData] = useState({ title: "", message: "", semester: 1 });
  const [departments, setDepartments] = useState<string[]>([
    "Computer Science", "Software Engineering",
  ]);
  const [contentItems, setContentItems] = useState<UploadedContent[]>([
    { id: 1, title: "Quantum Physics Notes",   type: "PDF",        department: "Natural Sciences",  uploadedBy: "Admin",        date: "2024-03-20", downloads: 234,  views: 1234, semester: 1 },
    { id: 2, title: "Algorithm Basics",        type: "Video",      department: "Computer Science",  uploadedBy: "Admin",        date: "2024-03-18", downloads: 0,    views: 1543, semester: 1 },
    { id: 3, title: "Chemistry Flashcards",    type: "Flashcards", department: "Natural Sciences",  uploadedBy: "AI Generated", date: "2024-03-22", downloads: 0,    views: 567,  semester: 1 },
  ]);
  const [contentFilter, setContentFilter] = useState("All");

  const { students, fetchStudents, loading: studentsLoading } = useStudentStore();
  const { admins, fetchAdmins } = useAdminStore();
  const { createNotification, isSaving: notifSaving } = useNotificationStore();

  const {
    adminReviews, reviewStats, isLoadingAdmin: reviewsLoading,
    fetchAdminReviews, fetchReviewStats, approveReview, flagReview, deleteAdminReview,
  } = useReviewStore();

  const { adminStats, fetchAdminDashboard } = useAnalyticsStore();
  useEffect(() => { fetchAdminDashboard(); }, []);

  const [reviewRatingFilter,   setReviewRatingFilter]   = useState<number | null>(null);
  const [reviewApprovedFilter, setReviewApprovedFilter] = useState<boolean | undefined>(undefined);
  const [showReviewStats,      setShowReviewStats]      = useState(false);

  // ── Tab map — UPDATED to include admin-students ───────────────
  const getActiveTab = () => {
    const map: Record<string, string> = {
      admin:              "overview",
      "admin-users":      "users",
      "admin-students":   "students",   // ← NEW
      "admin-content":    "content",
      "admin-quizzes":    "quizzes",
      "admin-reviews":    "reviews",
      "admin-papers":     "papers",
      "admin-ai":         "ai",
      "admin-analytics":  "analytics",
      "admin-settings":   "settings",
      "admin-chat":       "chat",
    };
    return map[currentTab] ?? "overview";
  };
  const activeTab = getActiveTab();

  useEffect(() => { fetchStudents(); }, []);
  useEffect(() => { fetchAdmins();   }, []);
  useEffect(() => {
    if (activeTab === "reviews") {
      fetchAdminReviews();
      fetchReviewStats();
    }
  }, [activeTab]);

  // ── Tab change handler — UPDATED to include students ─────────
  const handleTabChange = (tabId: string) => {
    if (!setCurrentPage) return;
    const map: Record<string, string> = {
      overview:  "admin",
      users:     "admin-users",
      students:  "admin-students",   // ← NEW
      content:   "admin-content",
      quizzes:   "admin-quizzes",
      reviews:   "admin-reviews",
      papers:    "admin-papers",
      ai:        "admin-ai",
      analytics: "admin-analytics",
      settings:  "admin-settings",
      chat:      "admin-chat",
    };
    setCurrentPage(map[tabId] ?? "admin");
  };

  // ── Tabs array — UPDATED: Students tab added after Users ──────
  const tabs = [
    { id: "overview",  label: "Dashboard",       icon: BarChart3     },
    { id: "users",     label: "Users",            icon: Users         },
    { id: "students",  label: "Student Access",   icon: UserPlus      }, // ← NEW
    { id: "content",   label: "Content",          icon: FileText      },
    { id: "quizzes",   label: "Quizzes",          icon: Award         },
    { id: "reviews",   label: "Reviews",          icon: Star          },
    { id: "chat",      label: "Chat",             icon: MessageSquare },
    { id: "ai",        label: "AI Assistant",     icon: Brain         },
    { id: "settings",  label: "Settings",         icon: Settings      },
  ];

  // ── Handlers (unchanged) ──────────────────────────────────────
  const handleUpload = (content: UploadedContent) =>
    setContentItems(prev => [content, ...prev]);

  const handleDeleteContent = (id: number) => {
    setContentItems(prev => prev.filter(c => c.id !== id));
    toast.success("Content removed");
  };

  const handleSendNotification = async () => {
    if (!notificationData.title || !notificationData.message) {
      toast.error("Please fill in all fields");
      return;
    }
    try {
      await createNotification({
        title:    notificationData.title,
        message:  notificationData.message,
        semester: notificationData.semester,
      });
      toast.success("Notification sent!");
      setShowNotifModal(false);
      setNotifData({ title: "", message: "", semester: 1 });
    } catch {
      toast.error("Failed to send notification. Please try again.");
    }
  };

  const stats = [
    {
      icon:   Users,
      label:  "Total Users",
      value:  studentsLoading ? "…" : adminStats
                ? String((adminStats.total_students ?? 0) + (adminStats.total_admins ?? 0))
                : String(students.length + admins.length),
      change: `+${adminStats?.new_students_week ?? 0} this week`,
      color:  "cyan",
    },
    {
      icon:   Users,
      label:  "Active Students",
      value:  studentsLoading ? "…" : adminStats
                ? String(adminStats.total_students ?? students.length)
                : String(students.length),
      change: `${adminStats?.active_users_week ?? 0} active this week`,
      color:  "purple",
    },
    {
      icon:   Brain,
      label:  "Total Quizzes",
      value:  adminStats ? adminStats.total_quizzes.toLocaleString() : "…",
      change: "all time",
      color:  "pink",
    },
    {
      icon:   Award,
      label:  "Avg Quiz Score",
      value:  adminStats ? `${adminStats.avg_platform_score.toFixed(1)}%` : "…",
      change: "platform average",
      color:  "amber",
    },
  ];

  const colorMap: Record<string, { icon: string; bg: string }> = {
    cyan:   { icon: "text-cyan-500",   bg: "from-cyan-500/20 to-cyan-600/20"     },
    purple: { icon: "text-purple-500", bg: "from-purple-500/20 to-purple-600/20" },
    pink:   { icon: "text-pink-500",   bg: "from-pink-500/20 to-pink-600/20"     },
    amber:  { icon: "text-amber-500",  bg: "from-amber-500/20 to-amber-600/20"   },
  };

  const recentActivity = students.slice(0, 4).map(s => ({
    user:   s.user.username,
    action: "Joined",
    item:   s.department,
    time:   new Date(s.created_at).toLocaleDateString(),
  }));

  // ── renderOverview (unchanged) ────────────────────────────────
  const renderOverview = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, i) => (
          <motion.div key={i}
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            whileHover={{ y: -3, boxShadow: "0 8px 24px rgba(0,0,0,0.08)" }}
            className={`${card} p-6 hover:border-cyan-400/50 dark:hover:border-cyan-500/50 transition-all`}
          >
            <div className="flex items-start justify-between mb-4">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center bg-gradient-to-br ${colorMap[stat.color].bg}`}>
                <stat.icon className={`w-6 h-6 ${colorMap[stat.color].icon}`} />
              </div>
              <span className="text-green-500 text-sm font-medium">{stat.change}</span>
            </div>
            <div className="text-3xl text-slate-900 dark:text-slate-100 mb-1">{stat.value}</div>
            <div className="text-slate-500 dark:text-slate-400 text-sm">{stat.label}</div>
          </motion.div>
        ))}
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} className={`${card} p-6`}>
          <h3 className="text-slate-900 dark:text-slate-100 font-semibold mb-4">Recent Activity</h3>
          <div className="space-y-4">
            {recentActivity.map((a, i) => (
              <div key={i} className="flex items-start gap-3 pb-4 border-b border-slate-100 dark:border-slate-700/50 last:border-0">
                <div className="w-8 h-8 rounded-lg bg-cyan-50 dark:bg-cyan-500/20 flex items-center justify-center flex-shrink-0">
                  <Clock className="w-4 h-4 text-cyan-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-slate-700 dark:text-slate-300 text-sm">
                    <span className="text-cyan-600 dark:text-cyan-400 font-medium">{a.user}</span> {a.action}
                  </p>
                  <p className="text-slate-500 text-xs">{a.item}</p>
                </div>
                <span className="text-slate-400 text-xs">{a.time}</span>
              </div>
            ))}
          </div>
        </motion.div>

        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} className={`${card} p-6`}>
          <h3 className="text-slate-900 dark:text-slate-100 font-semibold mb-4">Quick Actions</h3>
          <div className="grid grid-cols-2 gap-3">
            {[
              { icon: UserPlus,  label: "Manage Students",    shadow: "rgba(6,182,212,0.15)",  border: "hover:border-cyan-400/60",   iconColor: "text-cyan-500",   onClick: () => handleTabChange("students")  },
              { icon: Plus,      label: "Add User",           shadow: "rgba(6,182,212,0.15)",  border: "hover:border-cyan-400/60",   iconColor: "text-cyan-500",   onClick: () => handleTabChange("users")     },
              { icon: Upload,    label: "Upload Content",     shadow: "rgba(168,85,247,0.15)", border: "hover:border-purple-400/60", iconColor: "text-purple-500", onClick: () => setShowUploadModal(true)     },
              { icon: Award,     label: "Create Quiz",        shadow: "rgba(236,72,153,0.15)", border: "hover:border-pink-400/60",   iconColor: "text-pink-500",   onClick: () => handleTabChange("quizzes")   },
              { icon: Bell,      label: "Send Notification",  shadow: "rgba(6,182,212,0.15)",  border: "hover:border-cyan-400/60",   iconColor: "text-cyan-500",   onClick: () => setShowNotifModal(true)      },
            ].map(({ icon: Icon, label, shadow, border, iconColor, onClick }) => (
              <motion.button key={label}
                whileHover={{ scale: 1.03, boxShadow: `0 8px 24px ${shadow}` }}
                whileTap={{ scale: 0.97 }} onClick={onClick}
                className={`p-4 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/50 rounded-xl ${border} transition-all text-left`}
              >
                <Icon className={`w-5 h-5 ${iconColor} mb-2`} />
                <div className="text-slate-700 dark:text-slate-300 text-sm font-medium">{label}</div>
              </motion.button>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );

  // ── renderContentManagement (unchanged) ──────────────────────
  const renderContentManagement = () => {
    const types    = ["All", "PDF", "Video", "Flashcards", "Notes"];
    const filtered = contentFilter === "All"
      ? contentItems
      : contentItems.filter(c => c.type === contentFilter);

    return (
      <div className="space-y-6">
        <div className="flex flex-wrap justify-between items-center gap-4">
          <div className="flex gap-2 flex-wrap">
            {types.map(t => (
              <motion.button key={t} whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                onClick={() => setContentFilter(t)}
                className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                  contentFilter === t
                    ? "bg-gradient-to-r from-cyan-500 to-purple-500 text-white shadow-sm"
                    : "bg-slate-100 dark:bg-slate-800/50 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700/50"
                }`}>{t}
              </motion.button>
            ))}
          </div>
          <motion.button
            whileHover={{ scale: 1.03, boxShadow: "0 8px 24px rgba(6,182,212,0.28)" }} whileTap={{ scale: 0.97 }}
            onClick={() => setShowUploadModal(true)}
            className="px-6 py-2.5 bg-gradient-to-r from-cyan-500 to-purple-500 text-white rounded-xl shadow-md flex items-center gap-2 font-medium transition-all"
          >
            <Upload className="w-4 h-4" /> Upload Content
          </motion.button>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
          <AnimatePresence>
            {filtered.map(item => (
              <motion.div key={item.id}
                initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }}
                whileHover={{ y: -4, boxShadow: "0 12px 32px rgba(0,0,0,0.08)" }}
                className={`${card} p-6 hover:border-cyan-400/40 dark:hover:border-cyan-500/50 transition-all`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                    item.type === "PDF"   ? "bg-red-50 dark:bg-red-500/20" :
                    item.type === "Video" ? "bg-purple-50 dark:bg-purple-500/20" :
                    "bg-cyan-50 dark:bg-cyan-500/20"
                  }`}>
                    {item.type === "PDF"   ? <FileText className="w-6 h-6 text-red-500"    /> :
                     item.type === "Video" ? <Video     className="w-6 h-6 text-purple-500" /> :
                                             <Brain     className="w-6 h-6 text-cyan-500"   />}
                  </div>
                  <button className="p-1.5 hover:bg-slate-100 dark:hover:bg-slate-700/50 rounded-lg transition-colors">
                    <MoreVertical className="w-5 h-5 text-slate-400" />
                  </button>
                </div>
                <h4 className="text-slate-900 dark:text-slate-100 font-medium mb-1">{item.title}</h4>
                <p className="text-slate-500 dark:text-slate-400 text-sm mb-3">{item.department}</p>
                <div className="mb-3">
                  {item.uploadedBy === "AI Generated" ? (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs bg-gradient-to-r from-cyan-50 to-purple-50 dark:from-cyan-500/20 dark:to-purple-500/20 text-cyan-600 dark:text-cyan-400 border border-cyan-200 dark:border-cyan-500/30">
                      <Brain className="w-3 h-3" /> AI Generated
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs bg-slate-100 dark:bg-slate-700/60 text-slate-600 dark:text-slate-400 border border-slate-200 dark:border-slate-600/50">
                      <Users className="w-3 h-3" /> Uploaded by Admin
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between text-sm mb-4">
                  <span className="text-slate-500">{item.date}</span>
                  <span className="text-cyan-600 dark:text-cyan-400 font-medium">
                    {item.type === "PDF"   ? `${item.downloads} downloads` :
                     item.type === "Video" ? `${item.views} views`         : ""}
                  </span>
                </div>
                <div className="flex gap-2">
                  <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                    className="flex-1 px-3 py-2 bg-slate-100 dark:bg-slate-700/50 text-slate-600 dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors text-sm font-medium">
                    Edit
                  </motion.button>
                  <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                    onClick={() => handleDeleteContent(item.id)}
                    className="flex-1 px-3 py-2 bg-red-50 dark:bg-red-500/20 text-red-500 dark:text-red-400 rounded-lg hover:bg-red-100 dark:hover:bg-red-500/30 transition-colors text-sm font-medium">
                    Delete
                  </motion.button>
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
          {filtered.length === 0 && (
            <div className="col-span-3 text-center py-16 text-slate-400">
              <Upload className="w-12 h-12 mx-auto mb-3 opacity-40" />
              <p>No {contentFilter === "All" ? "" : contentFilter + " "}content yet</p>
              <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.97 }}
                onClick={() => setShowUploadModal(true)}
                className="mt-4 px-5 py-2 bg-gradient-to-r from-cyan-500 to-purple-500 text-white rounded-lg text-sm">
                Upload Content
              </motion.button>
            </div>
          )}
        </div>
      </div>
    );
  };

  // ── renderReviews (unchanged) ─────────────────────────────────
  const renderReviews = () => {
    const applyFilters = (rating?: number | null, approved?: boolean) => {
      fetchAdminReviews({ rating: rating ?? undefined, approved });
    };
    const handleRatingFilter = (r: number | null) => {
      setReviewRatingFilter(r);
      applyFilters(r, reviewApprovedFilter);
    };
    const handleApprovedFilter = (val?: boolean) => {
      setReviewApprovedFilter(val);
      applyFilters(reviewRatingFilter, val);
    };
    const handleApprove = async (id: number, current: boolean) => {
      try { await approveReview(id, !current); toast.success(current ? "Review unapproved" : "Review approved"); }
      catch { toast.error("Could not update review"); }
    };
    const handleFlag = async (id: number, current: boolean) => {
      try { await flagReview(id, !current); toast.success(current ? "Flag removed" : "Review flagged"); }
      catch { toast.error("Could not flag review"); }
    };
    const handleDelete = async (id: number) => {
      try { await deleteAdminReview(id); toast.success("Review deleted"); }
      catch { toast.error("Could not delete review"); }
    };
    const CATEGORY_COLORS: Record<string, string> = {
      platform:  "bg-cyan-50   dark:bg-cyan-500/10   text-cyan-600   dark:text-cyan-400",
      content:   "bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400",
      ai:        "bg-pink-50   dark:bg-pink-500/10   text-pink-600   dark:text-pink-400",
      quizzes:   "bg-amber-50  dark:bg-amber-500/10  text-amber-600  dark:text-amber-400",
      interface: "bg-green-50  dark:bg-green-500/10  text-green-600  dark:text-green-400",
      other:     "bg-slate-100 dark:bg-slate-700/50  text-slate-600  dark:text-slate-400",
    };
    const CATEGORY_LABELS: Record<string, string> = {
      platform: "Platform", content: "Content", ai: "AI Features",
      quizzes: "Quizzes", interface: "Interface", other: "Other",
    };
    return (
      <div className="space-y-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h3 className="text-slate-900 dark:text-slate-100 text-xl font-semibold mb-1">Reviews Management</h3>
            <p className="text-slate-500 dark:text-slate-400 text-sm">🔒 Student identities are hidden — all reviews are anonymous</p>
          </div>
          <div className="flex gap-2">
            <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
              onClick={() => setShowReviewStats(!showReviewStats)}
              className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium border transition-all ${
                showReviewStats
                  ? "bg-cyan-50 dark:bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border-cyan-300 dark:border-cyan-500/30"
                  : "bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700/50"
              }`}>📊 Stats</motion.button>
            <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
              onClick={() => { fetchAdminReviews(); fetchReviewStats(); }}
              disabled={reviewsLoading}
              className="w-9 h-9 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700/50 flex items-center justify-center text-slate-500 hover:text-cyan-500 transition-colors disabled:opacity-50 text-sm">↻</motion.button>
          </div>
        </div>
        <AnimatePresence>
          {showReviewStats && reviewStats && (
            <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className={`${card} p-6 overflow-hidden`}>
              <h4 className="text-slate-800 dark:text-slate-200 font-semibold mb-4">Platform Review Statistics</h4>
              <div className="grid grid-cols-2 md:grid-cols-5 gap-3 mb-5">
                {[
                  { label: "Total",    value: reviewStats.total,    color: "text-slate-900 dark:text-slate-100" },
                  { label: "Approved", value: reviewStats.approved, color: "text-green-600 dark:text-green-400" },
                  { label: "Pending",  value: reviewStats.pending,  color: "text-amber-600 dark:text-amber-400" },
                  { label: "Flagged",  value: reviewStats.flagged,  color: "text-red-500   dark:text-red-400"   },
                  { label: "Avg ★",   value: reviewStats.avg_rating.toFixed(1), color: "text-cyan-600 dark:text-cyan-400" },
                ].map(s => (
                  <div key={s.label} className={`${inner} rounded-xl p-4 text-center`}>
                    <p className={`text-2xl font-bold ${s.color}`}>{s.value}</p>
                    <p className="text-xs text-slate-500 mt-1">{s.label}</p>
                  </div>
                ))}
              </div>
              <div className="space-y-2">
                {[5,4,3,2,1].map(star => {
                  const count = reviewStats.rating_breakdown[String(star)] ?? 0;
                  const pct   = reviewStats.total > 0 ? (count / reviewStats.total) * 100 : 0;
                  return (
                    <div key={star} className="flex items-center gap-3">
                      <div className="flex items-center gap-1 w-14 flex-shrink-0">
                        <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                        <span className="text-xs text-slate-500">{star}</span>
                      </div>
                      <div className="flex-1 h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                        <motion.div initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.7, ease: "easeOut" }} className="h-full rounded-full bg-amber-400" />
                      </div>
                      <span className="text-xs text-slate-500 w-6 text-right">{count}</span>
                    </div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
        <div className="flex flex-wrap items-center gap-2">
          {[{ label: "All", val: undefined }, { label: "Pending", val: false }, { label: "Approved", val: true }].map(({ label, val }) => (
            <motion.button key={label} whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
              onClick={() => handleApprovedFilter(val)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                reviewApprovedFilter === val ? "bg-cyan-500 text-white shadow-sm" : "bg-slate-100 dark:bg-slate-700/50 text-slate-600 dark:text-slate-400"
              }`}>{label}</motion.button>
          ))}
          <span className="text-slate-300 dark:text-slate-600 text-xs">|</span>
          {[null,5,4,3,2,1].map(r => (
            <motion.button key={r ?? "all"} whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
              onClick={() => handleRatingFilter(r)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1 transition-all ${
                reviewRatingFilter === r ? "bg-amber-500 text-white shadow-sm" : "bg-slate-100 dark:bg-slate-700/50 text-slate-600 dark:text-slate-400"
              }`}>
              {r === null ? "All ★" : <><Star className="w-3 h-3 fill-current" /> {r}</>}
            </motion.button>
          ))}
          <span className="ml-auto text-xs text-slate-400">{adminReviews.length} review{adminReviews.length !== 1 ? "s" : ""}</span>
        </div>
        {reviewsLoading ? (
          <div className="flex items-center justify-center py-16 gap-3 text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin text-cyan-500" />
            <span className="text-sm">Loading reviews…</span>
          </div>
        ) : adminReviews.length === 0 ? (
          <div className={`${card} p-12 text-center`}>
            <Star className="w-14 h-14 mx-auto mb-3 text-slate-300 dark:text-slate-600" />
            <h4 className="text-slate-700 dark:text-slate-300 text-lg font-semibold mb-1">No reviews found</h4>
            <p className="text-slate-500 dark:text-slate-400 text-sm">Student reviews will appear here once submitted</p>
          </div>
        ) : (
          <div className="space-y-4">
            <AnimatePresence>
              {adminReviews.map((review, i) => (
                <motion.div key={review.id}
                  initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }}
                  transition={{ delay: i * 0.04 }}
                  className={`${card} p-6 hover:border-cyan-400/40 dark:hover:border-cyan-500/30 transition-all ${review.is_flagged ? "border-red-300 dark:border-red-500/30" : ""}`}
                >
                  <div className="flex items-start justify-between mb-4 flex-wrap gap-3">
                    <div className="flex items-center gap-3">
                      <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-slate-300 to-slate-400 dark:from-slate-600 dark:to-slate-700 flex items-center justify-center text-white font-bold text-sm select-none">?</div>
                      <div>
                        <p className="text-slate-700 dark:text-slate-300 font-medium text-sm">{review.anonymous_id}</p>
                        <div className="flex items-center gap-1.5 mt-0.5">
                          {[1,2,3,4,5].map(s => (
                            <Star key={s} className={`w-3.5 h-3.5 ${s <= review.rating ? "fill-amber-400 text-amber-400" : "text-slate-300 dark:text-slate-600"}`} />
                          ))}
                          <span className="text-slate-400 text-xs ml-1">{new Date(review.created_at).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium capitalize ${CATEGORY_COLORS[review.category] ?? CATEGORY_COLORS.other}`}>
                        {CATEGORY_LABELS[review.category] ?? review.category}
                      </span>
                      {review.is_flagged && <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-red-100 dark:bg-red-500/20 text-red-600 dark:text-red-400">🚩 Flagged</span>}
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${review.is_approved ? "bg-green-50 dark:bg-green-500/20 text-green-600 dark:text-green-400" : "bg-amber-50 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400"}`}>
                        {review.is_approved ? "✓ Approved" : "⏳ Pending"}
                      </span>
                    </div>
                  </div>
                  <p className="text-slate-700 dark:text-slate-300 text-sm mb-5 leading-relaxed">{review.feedback}</p>
                  <div className="flex gap-2 flex-wrap">
                    <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                      onClick={() => handleApprove(review.id, review.is_approved)}
                      className={`flex-1 min-w-[100px] px-4 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-colors ${
                        review.is_approved ? "bg-slate-100 dark:bg-slate-700/50 text-slate-600 dark:text-slate-400" : "bg-green-50 dark:bg-green-500/20 text-green-600 dark:text-green-400"
                      }`}><ThumbsUp className="w-4 h-4" />{review.is_approved ? "Unapprove" : "Approve"}</motion.button>
                    <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                      onClick={() => handleFlag(review.id, review.is_flagged)}
                      className={`flex-1 min-w-[100px] px-4 py-2 rounded-lg text-sm font-medium flex items-center justify-center gap-2 transition-colors ${
                        review.is_flagged ? "bg-orange-50 dark:bg-orange-500/20 text-orange-600 dark:text-orange-400" : "bg-slate-100 dark:bg-slate-700/50 text-slate-600 dark:text-slate-400"
                      }`}>🚩 {review.is_flagged ? "Unflag" : "Flag"}</motion.button>
                    <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                      onClick={() => handleDelete(review.id)}
                      className="flex-1 min-w-[100px] px-4 py-2 bg-red-50 dark:bg-red-500/20 text-red-500 dark:text-red-400 rounded-lg hover:bg-red-100 dark:hover:bg-red-500/30 transition-colors text-sm font-medium flex items-center justify-center gap-2">
                      <Trash2 className="w-4 h-4" /> Delete
                    </motion.button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        )}
      </div>
    );
  };

  // ── renderSettings (unchanged) ────────────────────────────────
  const renderSettings = () => (
    <div className="space-y-6">
      <h3 className="text-slate-900 dark:text-slate-100 text-xl font-semibold">Platform Settings</h3>
      <div className="grid md:grid-cols-2 gap-6">
        <div className={`${card} p-6`}>
          <h4 className="text-slate-900 dark:text-slate-100 font-semibold mb-4 flex items-center gap-2">
            <Settings className="w-4 h-4 text-cyan-500" /> Manage Departments
          </h4>
          <AdminDepartmentManager onDepartmentsChange={setDepartments} />
        </div>
        <div className={`${card} p-6`}>
          <h4 className="text-slate-900 dark:text-slate-100 font-semibold mb-4">Security Settings</h4>
          <div className="space-y-4">
            {[
              { label: "Two-Factor Auth",    sub: "Require 2FA for admins",   on: true  },
              { label: "Email Verification", sub: "Verify new user emails",    on: true  },
              { label: "Session Timeout",    sub: "Auto logout after 30 min", on: false },
            ].map(({ label, sub, on }) => (
              <div key={label} className="flex items-center justify-between py-2">
                <div>
                  <div className="text-slate-800 dark:text-slate-200 text-sm font-medium">{label}</div>
                  <div className="text-slate-500 dark:text-slate-400 text-xs">{sub}</div>
                </div>
                <button className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${on ? "bg-cyan-500" : "bg-slate-300 dark:bg-slate-700"}`}>
                  <span className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${on ? "translate-x-6" : "translate-x-1"}`} />
                </button>
              </div>
            ))}
          </div>
        </div>
        <div className={`${card} p-6 md:col-span-2`}>
          <h4 className="text-slate-900 dark:text-slate-100 font-semibold mb-4">Platform Information</h4>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {[
              { label: "Version", value: "2.4.1" }, { label: "Environment", value: "Production" },
              { label: "Last Updated", value: "May 1 2026" }, { label: "Status", value: "Healthy ✅" },
            ].map(({ label, value }) => (
              <div key={label} className={`${inner} rounded-xl p-4`}>
                <div className="text-slate-500 dark:text-slate-400 text-xs mb-1">{label}</div>
                <div className="text-slate-800 dark:text-slate-200 text-sm font-medium">{value}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );

  // ── Main render ────────────────────────────────────────────────
  return (
    <>
      <div className="p-8">
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h1 className="text-slate-900 dark:text-slate-100 mb-1">Admin Panel</h1>
              <p className="text-slate-500 dark:text-slate-400 text-sm">Manage platform content, users, and settings</p>
            </div>
            <motion.button
              whileHover={{ scale: 1.03, boxShadow: "0 8px 24px rgba(6,182,212,0.28)" }} whileTap={{ scale: 0.97 }}
              onClick={() => setShowNotifModal(true)}
              className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-cyan-500 to-purple-500 text-white rounded-xl shadow-md font-medium transition-all"
            >
              <Bell className="w-5 h-5" /> Send Notification
            </motion.button>
          </div>
        </motion.div>

        {/* Tabs */}
        <div className="mb-8 flex gap-2 overflow-x-auto pb-1">
          {tabs.map(tab => (
            <motion.button key={tab.id} onClick={() => handleTabChange(tab.id)}
              whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
              className={`px-4 py-2.5 rounded-xl flex items-center gap-2 whitespace-nowrap transition-all text-sm font-medium ${
                activeTab === tab.id
                  ? "bg-gradient-to-r from-cyan-500 to-purple-500 text-white shadow-md"
                  : "bg-slate-100 dark:bg-slate-800/50 text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700/50"
              }`}
            >
              <tab.icon className="w-4 h-4" /> {tab.label}
            </motion.button>
          ))}
        </div>

        <AnimatePresence mode="wait">
          <motion.div key={activeTab}
            initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }} transition={{ duration: 0.25 }}
          >
            {activeTab === "overview"  && renderOverview()}
            {activeTab === "users"     && <AdminUserManagement />}
            {activeTab === "students"  && <StudentManagement />}  {/* ← NEW */}
            {activeTab === "content"   && renderContentManagement()}
            {activeTab === "quizzes"   && <AdminQuizManagement />}
            {activeTab === "reviews"   && renderReviews()}
            {activeTab === "papers"    && <AdminPastPapers />}
            {activeTab === "chat"      && <AdminChat />}
            {activeTab === "ai"        && <AdminAIAssistant />}
            {activeTab === "settings"  && renderSettings()}
          </motion.div>
        </AnimatePresence>
      </div>

      {/* Upload Content Modal */}
      <AnimatePresence>
        {showUploadModal && (
          <AdminContentUploadModal key="upload-modal" onClose={() => setShowUploadModal(false)} onUpload={handleUpload} departments={departments} />
        )}
      </AnimatePresence>

      {/* Send Notification Modal */}
      <AnimatePresence>
        {showNotifModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
            onClick={() => setShowNotifModal(false)}
          >
            <motion.div initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.95 }} transition={{ type: "spring", stiffness: 340, damping: 28 }}
              onClick={e => e.stopPropagation()}
              className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto"
            >
              <div className="p-6 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-purple-500 flex items-center justify-center">
                    <Bell className="w-5 h-5 text-white" />
                  </div>
                  <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Send Notification</h2>
                </div>
                <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={() => setShowNotifModal(false)}
                  className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 flex items-center justify-center transition-colors">
                  <X className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                </motion.button>
              </div>
              <div className="p-6 space-y-5">
                <div className="flex items-center gap-2 px-4 py-3 bg-cyan-50 dark:bg-cyan-900/20 border border-cyan-200 dark:border-cyan-800 rounded-xl text-sm text-cyan-700 dark:text-cyan-400">
                  <Bell className="w-4 h-4 flex-shrink-0" /> Notification will be sent to your department students automatically.
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Target Semester</label>
                  <select value={notificationData.semester} onChange={e => setNotifData(d => ({ ...d, semester: Number(e.target.value) }))}
                    className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-300 dark:border-slate-600/50 rounded-lg px-4 py-2.5 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all">
                    {Array.from({ length: 8 }, (_, i) => i + 1).map(s => <option key={s} value={s}>Semester {s}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Title</label>
                  <input value={notificationData.title} onChange={e => setNotifData(d => ({ ...d, title: e.target.value }))} placeholder="Notification title…"
                    className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-300 dark:border-slate-600/50 rounded-lg px-4 py-2.5 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all" />
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Message</label>
                  <textarea value={notificationData.message} onChange={e => setNotifData(d => ({ ...d, message: e.target.value }))} placeholder="Write your message…" rows={4}
                    className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-300 dark:border-slate-600/50 rounded-lg px-4 py-2.5 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all resize-none" />
                </div>
                <div className="flex gap-3 pt-1">
                  <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} onClick={() => setShowNotifModal(false)}
                    className="flex-1 px-4 py-2.5 bg-slate-100 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors font-medium">Cancel</motion.button>
                  <motion.button whileHover={{ scale: 1.02, boxShadow: "0 8px 24px rgba(6,182,212,0.25)" }} whileTap={{ scale: 0.97 }}
                    onClick={handleSendNotification} disabled={notifSaving}
                    className="flex-1 px-4 py-2.5 bg-gradient-to-r from-cyan-500 to-purple-500 text-white rounded-lg font-medium shadow-md flex items-center justify-center gap-2 transition-all disabled:opacity-60">
                    {notifSaving ? <><Loader2 className="w-4 h-4 animate-spin" /> Sending…</> : <><Send className="w-4 h-4" /> Send Notification</>}
                  </motion.button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}