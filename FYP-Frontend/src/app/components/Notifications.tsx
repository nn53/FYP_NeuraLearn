import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Bell, Calendar, Clock, BookOpen, AlertCircle, CheckCircle, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
// 🔄 ADDED: real store (localStorage notification reads removed)
import { useNotificationStore } from '../../store/notificationStore';
import { useAuthStore } from '../../store/authStore';
import type { ApiNotification } from '../../services/notificationService';

// 🔄 CHANGED: local display shape (was: had 'type' field; now has semester + department from API)
interface DisplayNotification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  semester: number;
  department: string;
  read: boolean;   // local UI only — API has no read endpoint
}

// 🔄 ADDED: map API notification → local display shape
function mapApiNotif(n: ApiNotification): DisplayNotification {
  return {
    id:         String(n.id),
    title:      n.title,
    message:    n.message,
    timestamp:  n.created_at,
    semester:   n.semester,
    department: n.department,
    read:       false,
  };
}

// 🔄 CHANGED: icon derived from department keyword (was: from 'type' field)
function getIcon(notif: DisplayNotification) {
  const dept = notif.department.toLowerCase();
  if (dept.includes('science') || dept.includes('physics') || dept.includes('bio')) return BookOpen;
  if (dept.includes('computer') || dept.includes('engineering'))                     return AlertCircle;
  return Bell;
}

// Colour cycling by department initial
const COLORS = ['cyan', 'purple', 'pink', 'amber'] as const;
function getColor(notif: DisplayNotification): string {
  return COLORS[(notif.department.charCodeAt(0) || 0) % COLORS.length];
}

const colorClass: Record<string, string> = {
  cyan:   'bg-cyan-100 dark:bg-cyan-500/20 text-cyan-600 dark:text-cyan-400',
  purple: 'bg-purple-100 dark:bg-purple-500/20 text-purple-600 dark:text-purple-400',
  pink:   'bg-pink-100 dark:bg-pink-500/20 text-pink-600 dark:text-pink-400',
  amber:  'bg-amber-100 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400',
};

// ─── Read-state persistence ───────────────────────────────────────────────────
// API has no read endpoint; we mirror read IDs to localStorage per user.

function loadReadIds(userKey: string): Set<string> {
  try {
    const raw = localStorage.getItem(`notif_read_${userKey}`);
    return raw ? new Set(JSON.parse(raw)) : new Set();
  } catch { return new Set(); }
}
function saveReadIds(userKey: string, ids: Set<string>) {
  localStorage.setItem(`notif_read_${userKey}`, JSON.stringify([...ids]));
}

// ─── Component ────────────────────────────────────────────────────────────────

export default function Notifications({ user }: { user?: any }) {
  // 🔄 CHANGED: data now from notificationStore (was: useState + localStorage merge)
  const { user: authUser } = useAuthStore();
  const currentUser = user ?? authUser;
  const userKey = currentUser?.email || currentUser?.username || 'guest';

  const {
    notifications: apiNotifications,
    isLoading,
    fetchNotifications,
    deleteNotification: storeDelete,
  } = useNotificationStore();

  // UI-only state — kept exactly as original
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  // 🔄 ADDED: read IDs set (local-only, mirrored to localStorage)
  const [readIds, setReadIds] = useState<Set<string>>(() => loadReadIds(userKey));

  // 🔄 CHANGED: was useEffect loading from localStorage + adminNotifications merge;
  //            now just fetchNotifications() — backend already scopes to correct user
  useEffect(() => {
    fetchNotifications();
    setReadIds(loadReadIds(userKey));
  }, [fetchNotifications, userKey]);

  // 🔄 CHANGED: derive display list from API data + local read state
  const notifications: DisplayNotification[] = apiNotifications.map((n) => ({
    ...mapApiNotif(n),
    read: readIds.has(String(n.id)),
  }));

  // ── Handlers — kept exactly as original, implementation swapped ───────────

  // 🔄 CHANGED: was mutating local state array; now updates readIds set
  const markAsRead = (id: string) => {
    const next = new Set(readIds).add(id);
    setReadIds(next);
    saveReadIds(userKey, next);
  };

  // 🔄 CHANGED: was updating local array; now marks all API notif IDs as read
  const markAllAsRead = () => {
    const next = new Set(notifications.map((n) => n.id));
    setReadIds(next);
    saveReadIds(userKey, next);
    toast.success('All marked as read');
  };

  // 🔄 CHANGED: admin → calls API; student → dismisses locally (no delete API access)
  const deleteNotification = async (id: string) => {
    if (currentUser?.role === 'admin') {
      try {
        await storeDelete(Number(id));
        toast.success('Deleted');
      } catch {
        toast.error('Failed to delete notification.');
      }
    } else {
      // Students cannot delete via API — just dismiss from their view
      markAsRead(id);
      toast.success('Dismissed');
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;
  const filtered    = filter === 'all' ? notifications : notifications.filter((n) => !n.read);

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950">
      <div className="p-6 md:p-8 lg:p-10 max-w-[1000px] mx-auto">

        {/* Header — kept exactly as original */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-3">
              <div className="relative">
                <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-purple-500 flex items-center justify-center">
                  <Bell className="w-5 h-5 text-white" />
                </div>
                {unreadCount > 0 && (
                  <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }}
                    className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 rounded-full flex items-center justify-center text-xs font-bold text-white">
                    {unreadCount}
                  </motion.div>
                )}
              </div>
              <div>
                <h1 className="text-3xl font-semibold text-slate-900 dark:text-slate-100">Notifications</h1>
                <p className="text-slate-600 dark:text-slate-400">Stay updated</p>
              </div>
            </div>
            {unreadCount > 0 && (
              <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }} onClick={markAllAsRead}
                className="px-4 py-2 rounded-xl bg-cyan-50 dark:bg-cyan-500/10 text-cyan-700 dark:text-cyan-400 font-medium hover:bg-cyan-100 dark:hover:bg-cyan-500/20 flex items-center gap-2">
                <CheckCircle className="w-4 h-4" /> Mark all read
              </motion.button>
            )}
          </div>
        </motion.div>

        {/* 🔄 ADDED: loading spinner (was: no loading state) */}
        {isLoading && (
          <div className="flex justify-center py-12">
            <div className="w-6 h-6 border-2 border-cyan-500 border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {/* Filter tabs — kept exactly as original */}
        {!isLoading && (
          <div className="flex gap-2 mb-6">
            {(['all', 'unread'] as const).map((f) => (
              <motion.button key={f} onClick={() => setFilter(f)}
                className={`relative px-6 py-2.5 rounded-lg font-medium ${
                  filter === f ? 'text-cyan-700 dark:text-cyan-400' : 'text-slate-600 dark:text-slate-400'
                }`}>
                {filter === f && <motion.div layoutId="filterTab" className="absolute inset-0 bg-cyan-50 dark:bg-cyan-500/20 rounded-lg" />}
                <span className="relative">{f.charAt(0).toUpperCase() + f.slice(1)} ({f === 'all' ? notifications.length : unreadCount})</span>
              </motion.button>
            ))}
          </div>
        )}

        {/* Empty state */}
        {!isLoading && filtered.length === 0 && (
          <div className="text-center py-16 text-slate-400">
            <Bell className="w-12 h-12 mx-auto mb-3 opacity-40" />
            <p>{filter === 'unread' ? 'No unread notifications.' : 'No notifications yet.'}</p>
          </div>
        )}

        {/* List — kept exactly as original; only data references changed */}
        <div className="space-y-3">
          <AnimatePresence mode="popLayout">
            {filtered.map((n, i) => {
              const Icon  = getIcon(n);
              const color = getColor(n);
              return (
                <motion.div
                  key={n.id}
                  layout
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: 20 }}
                  transition={{ delay: i * 0.05 }}
                  className={`bg-white dark:bg-slate-800/50 rounded-2xl p-5 border ${
                    !n.read
                      ? 'border-cyan-200 dark:border-cyan-500/30 shadow-md'
                      : 'border-slate-200/60 dark:border-slate-700/50 shadow-sm'
                  } hover:shadow-lg transition-all`}
                >
                  <div className="flex items-start gap-4">
                    {/* Icon */}
                    <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${colorClass[color] ?? colorClass.cyan}`}>
                      <Icon className="w-6 h-6" />
                    </div>

                    <div className="flex-1">
                      <div className="flex items-start justify-between gap-3 mb-2">
                        <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                          {n.title}
                          {!n.read && <span className="ml-2 inline-block w-2 h-2 bg-cyan-500 rounded-full" />}
                        </h3>
                        <div className="flex gap-2">
                          {!n.read && (
                            <button onClick={() => markAsRead(n.id)}
                              className="text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400">
                              <CheckCircle className="w-5 h-5" />
                            </button>
                          )}
                          <button onClick={() => deleteNotification(n.id)}
                            className="text-slate-400 hover:text-red-600 dark:hover:text-red-400">
                            <Trash2 className="w-5 h-5" />
                          </button>
                        </div>
                      </div>

                      <p className="text-slate-600 dark:text-slate-400 mb-3">{n.message}</p>

                      {/* 🔄 CHANGED: timestamp + semester badge (was: just timestamp) */}
                      <div className="flex items-center gap-3 text-sm text-slate-500">
                        <span className="flex items-center gap-1">
                          <Clock className="w-4 h-4" />
                          {new Date(n.timestamp).toLocaleString()}
                        </span>
                        <span className="flex items-center gap-1 text-xs px-2 py-0.5 rounded-full
                          bg-cyan-50 dark:bg-cyan-900/20 text-cyan-700 dark:text-cyan-400">
                          <BookOpen className="w-3 h-3" /> Sem {n.semester}
                        </span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

      </div>
    </div>
  );
}