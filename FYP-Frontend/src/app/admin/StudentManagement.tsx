// src/app/admin/StudentManagement.tsx
// ─────────────────────────────────────────────────────────────────────────────
// Admin panel for managing the student whitelist.
// Features:
//   • Dashboard stats cards (total / registered / pending / inactive)
//   • Searchable, filterable table
//   • Add student modal (email + semester + department + full_name + notes)
//   • Edit modal  (semester, department, notes)
//   • Toggle access (activate / deactivate) without deleting
//   • Delete with confirmation dialog
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  UserPlus, Search, Filter, MoreVertical, Trash2,
  ToggleLeft, ToggleRight, Edit3, X, Check,
  Users, UserCheck, Clock, UserX, ChevronDown,
  AlertTriangle, Mail, BookOpen, Building2,
  RefreshCw, Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import api from '../../lib/axios';

// ── Types ─────────────────────────────────────────────────────

interface WhitelistEntry {
  id:               number;
  email:            string;
  semester:         number;
  semester_display: string;
  department:       string;
  full_name:        string;
  notes:            string;
  is_registered:    boolean;
  is_active:        boolean;
  registered_at:    string | null;
  added_by_username:string;
  created_at:       string;
}

interface Stats {
  total:      number;
  registered: number;
  pending:    number;
  inactive:   number;
}

interface AddFormData {
  email:      string;
  semester:   string;
  department: string;
  full_name:  string;
  notes:      string;
}

interface EditFormData {
  semester:   string;
  department: string;
  notes:      string;
}

const SEMESTERS = [1,2,3,4,5,6,7,8];

const DEPARTMENTS = [
  'Computer Science', 'Software Engineering',
];

// ── Stat card ─────────────────────────────────────────────────

interface StatCardProps {
  icon: React.ReactNode;
  label: string;
  value: number;
  color: string;
  delay?: number;
}

function StatCard({ icon, label, value, color, delay = 0 }: StatCardProps) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.4 }}
      className="bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 rounded-2xl p-6 flex items-center gap-4"
    >
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
        {icon}
      </div>
      <div>
        <p className="text-2xl font-bold text-slate-900 dark:text-slate-100">{value}</p>
        <p className="text-sm text-slate-500 dark:text-slate-400">{label}</p>
      </div>
    </motion.div>
  );
}

// ── Status badge ──────────────────────────────────────────────

function StatusBadge({ entry }: { entry: WhitelistEntry }) {
  if (!entry.is_active)
    return <span className="px-2.5 py-1 text-xs rounded-full bg-red-100 dark:bg-red-500/15 text-red-600 dark:text-red-400 font-medium">Revoked</span>;
  if (entry.is_registered)
    return <span className="px-2.5 py-1 text-xs rounded-full bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 font-medium">Registered</span>;
  return <span className="px-2.5 py-1 text-xs rounded-full bg-amber-100 dark:bg-amber-500/15 text-amber-600 dark:text-amber-400 font-medium">Pending</span>;
}

// ── Main component ────────────────────────────────────────────

export default function StudentManagement() {
  const [entries,    setEntries]    = useState<WhitelistEntry[]>([]);
  const [stats,      setStats]      = useState<Stats>({ total: 0, registered: 0, pending: 0, inactive: 0 });
  const [loading,    setLoading]    = useState(true);
  const [search,     setSearch]     = useState('');
  const [semFilter,  setSemFilter]  = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Modals
  const [showAdd,    setShowAdd]    = useState(false);
  const [editEntry,  setEditEntry]  = useState<WhitelistEntry | null>(null);
  const [deleteEntry,setDeleteEntry]= useState<WhitelistEntry | null>(null);
  const [actionMenu, setActionMenu] = useState<number | null>(null);

  // Add form
  const [addForm,    setAddForm]    = useState<AddFormData>({
    email: '', semester: '', department: '', full_name: '', notes: '',
  });
  const [addErrors,  setAddErrors]  = useState<Partial<AddFormData>>({});
  const [addLoading, setAddLoading] = useState(false);

  // Edit form
  const [editForm,   setEditForm]   = useState<EditFormData>({
    semester: '', department: '', notes: '',
  });
  const [editLoading,setEditLoading]= useState(false);

  // Toggle / delete loading
  const [actionLoading, setActionLoading] = useState<number | null>(null);

  // ── Fetch data ─────────────────────────────────────────────
  const fetchEntries = useCallback(async () => {
    setLoading(true);
    try {
      const params: Record<string, string> = {};
      if (search)       params.search     = search;
      if (semFilter)    params.semester   = semFilter;
      if (statusFilter === 'registered') params.is_registered = 'true';
      if (statusFilter === 'pending')    { params.is_registered = 'false'; params.is_active = 'true'; }
      if (statusFilter === 'inactive')   params.is_active = 'false';

      const [entriesRes, statsRes] = await Promise.all([
        api.get<WhitelistEntry[]>('/admin/students/', { params }),
        api.get<Stats>('/admin/students/stats/'),
      ]);
      setEntries(entriesRes.data);
      setStats(statsRes.data);
    } catch {
      toast.error('Failed to load student data.');
    } finally {
      setLoading(false);
    }
  }, [search, semFilter, statusFilter]);

  useEffect(() => { fetchEntries(); }, [fetchEntries]);

  // Close action menu on outside click
  useEffect(() => {
    const handler = () => setActionMenu(null);
    document.addEventListener('click', handler);
    return () => document.removeEventListener('click', handler);
  }, []);

  // ── Add student ────────────────────────────────────────────
  function validateAdd(): boolean {
    const errs: Partial<AddFormData> = {};
    if (!addForm.email.trim())      errs.email      = 'Email is required.';
    else if (!/\S+@\S+\.\S+/.test(addForm.email)) errs.email = 'Invalid email.';
    if (!addForm.semester)          errs.semester   = 'Semester is required.';
    if (!addForm.department.trim()) errs.department = 'Department is required.';
    setAddErrors(errs);
    return Object.keys(errs).length === 0;
  }

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    if (!validateAdd()) return;
    setAddLoading(true);
    try {
      await api.post('/admin/students/', {
        email:      addForm.email.trim().toLowerCase(),
        semester:   Number(addForm.semester),
        department: addForm.department.trim(),
        full_name:  addForm.full_name.trim(),
        notes:      addForm.notes.trim(),
      });
      toast.success(`${addForm.email} added to whitelist!`);
      setShowAdd(false);
      setAddForm({ email: '', semester: '', department: '', full_name: '', notes: '' });
      setAddErrors({});
      fetchEntries();
    } catch (err: any) {
      const msg = err.response?.data?.email?.[0] ?? err.response?.data?.detail ?? 'Failed to add student.';
      toast.error(msg);
    } finally {
      setAddLoading(false);
    }
  }

  // ── Edit student ───────────────────────────────────────────
  function openEdit(entry: WhitelistEntry) {
    setEditEntry(entry);
    setEditForm({
      semester:   String(entry.semester),
      department: entry.department,
      notes:      entry.notes,
    });
    setActionMenu(null);
  }

  async function handleEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editEntry) return;
    setEditLoading(true);
    try {
      await api.patch(`/admin/students/${editEntry.id}/`, {
        semester:   Number(editForm.semester),
        department: editForm.department.trim(),
        notes:      editForm.notes.trim(),
      });
      toast.success('Student details updated.');
      setEditEntry(null);
      fetchEntries();
    } catch {
      toast.error('Failed to update student.');
    } finally {
      setEditLoading(false);
    }
  }

  // ── Toggle access ──────────────────────────────────────────
  async function handleToggle(entry: WhitelistEntry) {
    setActionLoading(entry.id);
    setActionMenu(null);
    try {
      const { data } = await api.patch<{ detail: string; is_active: boolean }>(
        `/admin/students/${entry.id}/toggle/`
      );
      toast.success(data.detail);
      fetchEntries();
    } catch {
      toast.error('Failed to toggle access.');
    } finally {
      setActionLoading(null);
    }
  }

  // ── Delete student ─────────────────────────────────────────
  async function handleDelete() {
    if (!deleteEntry) return;
    setActionLoading(deleteEntry.id);
    try {
      await api.delete(`/admin/students/${deleteEntry.id}/`);
      toast.success('Student removed and access revoked.');
      setDeleteEntry(null);
      fetchEntries();
    } catch {
      toast.error('Failed to remove student.');
    } finally {
      setActionLoading(null);
    }
  }

  // ── Render ─────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 p-6">
      <div className="max-w-7xl mx-auto space-y-6">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -16 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between"
        >
          <div>
            <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">
              Student Management
            </h1>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-1">
              Pre-register student emails. Only whitelisted emails can sign up.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <motion.button
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
              onClick={fetchEntries}
              className="p-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-slate-700 dark:text-slate-400 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-all"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02, boxShadow: '0 8px 24px rgba(6,182,212,0.35)' }}
              whileTap={{ scale: 0.97 }}
              onClick={() => setShowAdd(true)}
              className="flex items-center gap-2 px-4 py-2.5 bg-gradient-to-r from-cyan-500 to-purple-500 text-white rounded-xl font-medium text-sm shadow-lg shadow-cyan-500/25 transition-all"
            >
              <UserPlus className="w-4 h-4" />
              Add Student
            </motion.button>
          </div>
        </motion.div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard icon={<Users className="w-6 h-6 text-cyan-600 dark:text-cyan-400" />}    label="Total"      value={stats.total}      color="bg-cyan-100 dark:bg-cyan-500/15"    delay={0}    />
          <StatCard icon={<UserCheck className="w-6 h-6 text-emerald-600 dark:text-emerald-400" />} label="Registered" value={stats.registered} color="bg-emerald-100 dark:bg-emerald-500/15" delay={0.05} />
          <StatCard icon={<Clock className="w-6 h-6 text-amber-600 dark:text-amber-400" />}  label="Pending"    value={stats.pending}    color="bg-amber-100 dark:bg-amber-500/15"   delay={0.1}  />
          <StatCard icon={<UserX className="w-6 h-6 text-red-600 dark:text-red-400" />}      label="Revoked"    value={stats.inactive}   color="bg-red-100 dark:bg-red-500/15"      delay={0.15} />
        </div>

        {/* Filters */}
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.2 }}
          className="bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 rounded-2xl p-4 flex flex-wrap gap-3"
        >
          {/* Search */}
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search email or name…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all"
            />
          </div>

          {/* Semester filter */}
          <div className="relative">
            <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <select
              value={semFilter}
              onChange={(e) => setSemFilter(e.target.value)}
              className="pl-9 pr-8 py-2.5 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 appearance-none transition-all"
            >
              <option value="">All Semesters</option>
              {SEMESTERS.map((s) => <option key={s} value={s}>Semester {s}</option>)}
            </select>
            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          </div>

          {/* Status filter */}
          <div className="relative">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="pl-4 pr-8 py-2.5 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-xl text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 appearance-none transition-all"
            >
              <option value="">All Status</option>
              <option value="registered">Registered</option>
              <option value="pending">Pending</option>
              <option value="inactive">Revoked</option>
            </select>
            <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
          </div>
        </motion.div>

        {/* Table */}
        <motion.div
          initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.25 }}
          className="bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 rounded-2xl overflow-hidden"
        >
          {loading ? (
            <div className="flex items-center justify-center py-20">
              <Loader2 className="w-8 h-8 animate-spin text-cyan-500" />
            </div>
          ) : entries.length === 0 ? (
            <div className="text-center py-20 text-slate-400">
              <Users className="w-10 h-10 mx-auto mb-3 opacity-40" />
              <p className="font-medium">No students found</p>
              <p className="text-sm mt-1">Add a student email to get started.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 dark:border-slate-700/50 bg-slate-50 dark:bg-slate-900/30">
                    {['Student', 'Semester', 'Department', 'Status', 'Added By', 'Added On', ''].map((h) => (
                      <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wide">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-700/30">
                  {entries.map((entry) => (
                    <motion.tr
                      key={entry.id}
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      className={`hover:bg-slate-50 dark:hover:bg-slate-700/20 transition-colors ${
                        !entry.is_active ? 'opacity-60' : ''
                      }`}
                    >
                      {/* Student email + name */}
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-900 dark:text-slate-100">{entry.email}</p>
                        {entry.full_name && (
                          <p className="text-xs text-slate-400 mt-0.5">{entry.full_name}</p>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                        {entry.semester_display}
                      </td>
                      <td className="px-4 py-3 text-slate-600 dark:text-slate-300">
                        {entry.department}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge entry={entry} />
                      </td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400 text-xs">
                        {entry.added_by_username}
                      </td>
                      <td className="px-4 py-3 text-slate-500 dark:text-slate-400 text-xs">
                        {new Date(entry.created_at).toLocaleDateString()}
                      </td>

                      {/* Action menu */}
                      <td className="px-4 py-3 relative">
                        {actionLoading === entry.id ? (
                          <Loader2 className="w-4 h-4 animate-spin text-slate-400" />
                        ) : (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setActionMenu(actionMenu === entry.id ? null : entry.id);
                            }}
                            className="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
                          >
                            <MoreVertical className="w-4 h-4" />
                          </button>
                        )}

                        <AnimatePresence>
                          {actionMenu === entry.id && (
                            <motion.div
                              initial={{ opacity: 0, scale: 0.95, y: -4 }}
                              animate={{ opacity: 1, scale: 1, y: 0 }}
                              exit={{ opacity: 0, scale: 0.95, y: -4 }}
                              transition={{ duration: 0.12 }}
                              onClick={(e) => e.stopPropagation()}
                              className="absolute right-0 top-10 z-20 w-44 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl shadow-xl overflow-hidden"
                            >
                              {/* Edit */}
                              <button
                                onClick={() => openEdit(entry)}
                                className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
                              >
                                <Edit3 className="w-4 h-4" /> Edit details
                              </button>

                              {/* Toggle */}
                              <button
                                onClick={() => handleToggle(entry)}
                                className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors"
                              >
                                {entry.is_active
                                  ? <><ToggleLeft  className="w-4 h-4 text-amber-500" /> Revoke access</>
                                  : <><ToggleRight className="w-4 h-4 text-emerald-500" /> Restore access</>
                                }
                              </button>

                              <div className="border-t border-slate-100 dark:border-slate-700" />

                              {/* Delete */}
                              <button
                                onClick={() => { setDeleteEntry(entry); setActionMenu(null); }}
                                className="w-full flex items-center gap-2.5 px-3 py-2.5 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors"
                              >
                                <Trash2 className="w-4 h-4" /> Remove student
                              </button>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </td>
                    </motion.tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </motion.div>
      </div>

      {/* ── Add Student Modal ── */}
      <AnimatePresence>
        {showAdd && (
          <Modal onClose={() => { setShowAdd(false); setAddErrors({}); }}>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/20 to-purple-500/20 flex items-center justify-center">
                <UserPlus className="w-5 h-5 text-cyan-500" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Add Student</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400">Only this email can register</p>
              </div>
            </div>

            <form onSubmit={handleAdd} className="space-y-4">
              {/* Email */}
              <FormField
                label="Gmail Address *"
                icon={<Mail className="w-4 h-4" />}
                error={addErrors.email}
              >
                <input
                  type="email"
                  value={addForm.email}
                  onChange={(e) => { setAddForm((p) => ({ ...p, email: e.target.value })); setAddErrors((p) => ({ ...p, email: '' })); }}
                  placeholder="student@gmail.com"
                  className={inputCls(!!addErrors.email)}
                  disabled={addLoading}
                />
              </FormField>

              {/* Semester + Department */}
              <div className="grid grid-cols-2 gap-3">
                <FormField label="Semester *" icon={<BookOpen className="w-4 h-4" />} error={addErrors.semester}>
                  <select
                    value={addForm.semester}
                    onChange={(e) => { setAddForm((p) => ({ ...p, semester: e.target.value })); setAddErrors((p) => ({ ...p, semester: '' })); }}
                    className={inputCls(!!addErrors.semester)}
                    disabled={addLoading}
                  >
                    <option value="">Select…</option>
                    {SEMESTERS.map((s) => <option key={s} value={s}>Semester {s}</option>)}
                  </select>
                </FormField>

                <FormField label="Department *" icon={<Building2 className="w-4 h-4" />} error={addErrors.department}>
                  <select
                    value={addForm.department}
                    onChange={(e) => { setAddForm((p) => ({ ...p, department: e.target.value })); setAddErrors((p) => ({ ...p, department: '' })); }}
                    className={inputCls(!!addErrors.department)}
                    disabled={addLoading}
                  >
                    <option value="">Select…</option>
                    {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </FormField>
              </div>

              {/* Full name (optional) */}
              <FormField label="Full Name (optional)">
                <input
                  type="text"
                  value={addForm.full_name}
                  onChange={(e) => setAddForm((p) => ({ ...p, full_name: e.target.value }))}
                  placeholder="Student's full name"
                  className={inputCls(false)}
                  disabled={addLoading}
                />
              </FormField>

              {/* Notes (optional) */}
              <FormField label="Admin Notes (optional)">
                <textarea
                  value={addForm.notes}
                  onChange={(e) => setAddForm((p) => ({ ...p, notes: e.target.value }))}
                  placeholder="Internal notes (not visible to student)"
                  rows={2}
                  className={`${inputCls(false)} resize-none`}
                  disabled={addLoading}
                />
              </FormField>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => { setShowAdd(false); setAddErrors({}); }}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-sm hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-all"
                >
                  Cancel
                </button>
                <motion.button
                  whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                  type="submit"
                  disabled={addLoading}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-500 text-white text-sm font-medium flex items-center justify-center gap-2 disabled:opacity-70 shadow-lg shadow-cyan-500/20"
                >
                  {addLoading
                    ? <><Loader2 className="w-4 h-4 animate-spin" /> Adding…</>
                    : <><Check className="w-4 h-4" /> Add Student</>
                  }
                </motion.button>
              </div>
            </form>
          </Modal>
        )}
      </AnimatePresence>

      {/* ── Edit Modal ── */}
      <AnimatePresence>
        {editEntry && (
          <Modal onClose={() => setEditEntry(null)}>
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/20 to-purple-500/20 flex items-center justify-center">
                <Edit3 className="w-5 h-5 text-cyan-500" />
              </div>
              <div>
                <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">Edit Student</h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 break-all">{editEntry.email}</p>
              </div>
            </div>

            <form onSubmit={handleEdit} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <FormField label="Semester">
                  <select
                    value={editForm.semester}
                    onChange={(e) => setEditForm((p) => ({ ...p, semester: e.target.value }))}
                    className={inputCls(false)}
                    disabled={editLoading}
                  >
                    {SEMESTERS.map((s) => <option key={s} value={s}>Semester {s}</option>)}
                  </select>
                </FormField>

                <FormField label="Department">
                  <select
                    value={editForm.department}
                    onChange={(e) => setEditForm((p) => ({ ...p, department: e.target.value }))}
                    className={inputCls(false)}
                    disabled={editLoading}
                  >
                    {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                  </select>
                </FormField>
              </div>

              <FormField label="Admin Notes">
                <textarea
                  value={editForm.notes}
                  onChange={(e) => setEditForm((p) => ({ ...p, notes: e.target.value }))}
                  rows={2}
                  className={`${inputCls(false)} resize-none`}
                  disabled={editLoading}
                />
              </FormField>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setEditEntry(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-sm hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-all"
                >
                  Cancel
                </button>
                <motion.button
                  whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                  type="submit"
                  disabled={editLoading}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-500 text-white text-sm font-medium flex items-center justify-center gap-2 disabled:opacity-70 shadow-lg shadow-cyan-500/20"
                >
                  {editLoading
                    ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</>
                    : <><Check className="w-4 h-4" /> Save Changes</>
                  }
                </motion.button>
              </div>
            </form>
          </Modal>
        )}
      </AnimatePresence>

      {/* ── Delete Confirm Dialog ── */}
      <AnimatePresence>
        {deleteEntry && (
          <Modal onClose={() => setDeleteEntry(null)} maxWidth="max-w-sm">
            <div className="text-center">
              <div className="w-14 h-14 rounded-full bg-red-100 dark:bg-red-500/15 flex items-center justify-center mx-auto mb-4">
                <AlertTriangle className="w-7 h-7 text-red-500" />
              </div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-2">
                Remove Student?
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 mb-1">
                You are about to remove:
              </p>
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200 mb-2 break-all">
                {deleteEntry.email}
              </p>
              {deleteEntry.is_registered && (
                <p className="text-xs text-red-400 mb-4 bg-red-50 dark:bg-red-500/10 p-2 rounded-lg">
                  ⚠️ This student has already registered. Their account will be deactivated.
                </p>
              )}
              <div className="flex gap-3">
                <button
                  onClick={() => setDeleteEntry(null)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 text-sm hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-all"
                >
                  Cancel
                </button>
                <motion.button
                  whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                  onClick={handleDelete}
                  disabled={actionLoading === deleteEntry.id}
                  className="flex-1 py-2.5 rounded-xl bg-red-500 text-white text-sm font-medium flex items-center justify-center gap-2 disabled:opacity-70 hover:bg-red-600 transition-all"
                >
                  {actionLoading === deleteEntry.id
                    ? <><Loader2 className="w-4 h-4 animate-spin" /> Removing…</>
                    : <><Trash2 className="w-4 h-4" /> Remove</>
                  }
                </motion.button>
              </div>
            </div>
          </Modal>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Reusable modal wrapper ────────────────────────────────────

function Modal({
  children,
  onClose,
  maxWidth = 'max-w-lg',
}: {
  children: React.ReactNode;
  onClose: () => void;
  maxWidth?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 16 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 16 }}
        transition={{ type: 'spring', stiffness: 300, damping: 25 }}
        className={`w-full ${maxWidth} bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-2xl relative`}
        onClick={(e) => e.stopPropagation()}
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-700 transition-all"
        >
          <X className="w-4 h-4" />
        </button>
        {children}
      </motion.div>
    </motion.div>
  );
}

// ── Form field wrapper ────────────────────────────────────────

function FormField({
  label,
  icon,
  error,
  children,
}: {
  label: string;
  icon?: React.ReactNode;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1.5">
        {label}
      </label>
      <div className="relative">
        {icon && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">
            {icon}
          </span>
        )}
        <div className={icon ? '[&>*]:pl-9' : ''}>{children}</div>
      </div>
      <AnimatePresence>
        {error && (
          <motion.p
            initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="text-red-400 text-xs mt-1 flex items-center gap-1"
          >
            <AlertTriangle className="w-3 h-3" /> {error}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

// ── Input class helper ────────────────────────────────────────

function inputCls(hasError: boolean): string {
  return [
    'w-full px-3 py-2.5 rounded-xl text-sm',
    'bg-slate-50 dark:bg-slate-900/50',
    'text-slate-900 dark:text-slate-100',
    'placeholder-slate-400 dark:placeholder-slate-500',
    'focus:outline-none focus:ring-2 transition-all',
    hasError
      ? 'border border-red-500 focus:ring-red-500/30'
      : 'border border-slate-200 dark:border-slate-700 focus:ring-cyan-500/50 focus:border-cyan-500/50',
  ].join(' ');
}