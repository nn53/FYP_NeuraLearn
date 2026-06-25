// src/app/components/AdminUserManagement.tsx
// ─────────────────────────────────────────────────────────────
// Wired to real API endpoints:
//   GET    /api/users/              → load all users
//   PATCH  /api/users/<id>/         → update role
//   DELETE /api/users/<id>/         → delete user
//   PATCH  /api/admin/students/<id>/toggle/ → toggle active
//
// Bulk import sends each row to POST /api/admin/students/
// (adds to whitelist so they can register)
// ─────────────────────────────────────────────────────────────

import { useState, useEffect, useRef, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Search, Plus, Trash2, CheckCircle2, XCircle,
  Filter, Mail, Lock, Shield, X, Users,
  FileSpreadsheet, Download, Upload, AlertCircle,
  Eye, ChevronDown, Loader2, RefreshCw, UserX,
} from 'lucide-react';
import { toast } from 'sonner';
import api from '../../lib/axios';

// ── Types ─────────────────────────────────────────────────────

interface UserRecord {
  id:         number;
  username:   string;
  email:      string;
  role:       'student' | 'admin';
  is_active:  boolean;
  created_at: string;
  // from student profile (may be absent for admins)
  department?: string;
  semester?:   number;
}

// What the API actually returns from /api/users/
interface APIUser {
  id:         number;
  username:   string;
  email:      string;
  role:       'student' | 'admin';
  is_active?: boolean;
  created_at: string;
}

// ── Add User Modal ─────────────────────────────────────────────

interface AddUserModalProps {
  onClose: () => void;
  onAdded: () => void;   // refresh list after add
}

function AddUserModal({ onClose, onAdded }: AddUserModalProps) {
  const [form, setForm] = useState({
    username: '', email: '', password: '',
    department: 'Computer Science', semester: '1',
  });
  const [errors,  setErrors]  = useState<Partial<typeof form>>({});
  const [loading, setLoading] = useState(false);

  const set = (k: keyof typeof form, v: string) => {
    setForm(f => ({ ...f, [k]: v }));
    setErrors(e => ({ ...e, [k]: '' }));
  };

  const validate = () => {
    const errs: Partial<typeof form> = {};
    if (!form.username.trim())                    errs.username   = 'Required';
    if (!form.email.trim())                       errs.email      = 'Required';
    else if (!/\S+@\S+\.\S+/.test(form.email))   errs.email      = 'Invalid email';
    if (!form.password || form.password.length < 8) errs.password = 'Min 8 characters';
    if (!form.department.trim())                  errs.department = 'Required';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    setLoading(true);
    try {
      // Step 1 — add to whitelist so the email is authorised
      await api.post('/admin/students/', {
        email:      form.email.trim().toLowerCase(),
        semester:   Number(form.semester),
        department: form.department,
        full_name:  form.username,
      });
      // Step 2 — register the account immediately
      await api.post('/auth/register/', {
        username: form.username.trim(),
        email:    form.email.trim().toLowerCase(),
        password: form.password,
        role:     'student',
      });
      toast.success(`${form.username} added successfully!`);
      onAdded();
      onClose();
    } catch (err: any) {
      const msg =
        err.response?.data?.email?.[0]      ??
        err.response?.data?.username?.[0]   ??
        err.response?.data?.detail          ??
        'Failed to add user.';
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  const DEPARTMENTS = [
    'Computer Science','Software Engineering',
  ];

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}>
      <motion.div initial={{ opacity: 0, scale: 0.94, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94 }} transition={{ type: 'spring', stiffness: 340, damping: 28 }}
        onClick={e => e.stopPropagation()}
        className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">

        {/* Header */}
        <div className="p-6 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-purple-500 flex items-center justify-center">
              <Users className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Add Student</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">Whitelists + registers in one step</p>
            </div>
          </div>
          <button onClick={onClose} className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 flex items-center justify-center transition-colors">
            <X className="w-4 h-4 text-slate-600 dark:text-slate-400" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {/* Username */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Username <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <Users className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input value={form.username} onChange={e => set('username', e.target.value)}
                placeholder="e.g. alice_johnson" disabled={loading}
                className={`w-full bg-slate-50 dark:bg-slate-900/50 border ${errors.username ? 'border-red-500' : 'border-slate-300 dark:border-slate-600/50'} rounded-lg pl-10 pr-4 py-2.5 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all disabled:opacity-50`} />
            </div>
            {errors.username && <p className="text-red-400 text-xs mt-1">{errors.username}</p>}
          </div>

          {/* Email */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Email <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input type="email" value={form.email} onChange={e => set('email', e.target.value)}
                placeholder="student@gmail.com" disabled={loading}
                className={`w-full bg-slate-50 dark:bg-slate-900/50 border ${errors.email ? 'border-red-500' : 'border-slate-300 dark:border-slate-600/50'} rounded-lg pl-10 pr-4 py-2.5 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all disabled:opacity-50`} />
            </div>
            {errors.email && <p className="text-red-400 text-xs mt-1">{errors.email}</p>}
          </div>

          {/* Password */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Password <span className="text-red-400">*</span>
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input type="password" value={form.password} onChange={e => set('password', e.target.value)}
                placeholder="Min 8 characters" disabled={loading}
                className={`w-full bg-slate-50 dark:bg-slate-900/50 border ${errors.password ? 'border-red-500' : 'border-slate-300 dark:border-slate-600/50'} rounded-lg pl-10 pr-4 py-2.5 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all disabled:opacity-50`} />
            </div>
            {errors.password && <p className="text-red-400 text-xs mt-1">{errors.password}</p>}
          </div>

          {/* Department + Semester */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Department</label>
              <select value={form.department} onChange={e => set('department', e.target.value)} disabled={loading}
                className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-300 dark:border-slate-600/50 rounded-lg px-3 py-2.5 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all disabled:opacity-50">
                {DEPARTMENTS.map(d => <option key={d}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Semester</label>
              <div className="relative">
                <Shield className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <select value={form.semester} onChange={e => set('semester', e.target.value)} disabled={loading}
                  className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-300 dark:border-slate-600/50 rounded-lg pl-9 pr-3 py-2.5 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all disabled:opacity-50">
                  {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Semester {s}</option>)}
                </select>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-2">
            <button type="button" onClick={onClose} disabled={loading}
              className="flex-1 px-5 py-2.5 bg-slate-100 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors disabled:opacity-50">
              Cancel
            </button>
            <motion.button type="submit" disabled={loading}
              whileHover={{ scale: loading ? 1 : 1.02, boxShadow: loading ? 'none' : '0 8px 24px rgba(6,182,212,0.25)' }}
              whileTap={{ scale: loading ? 1 : 0.97 }}
              className="flex-1 px-5 py-2.5 bg-gradient-to-r from-cyan-500 to-purple-500 text-white rounded-lg font-medium shadow-md flex items-center justify-center gap-2 transition-all disabled:opacity-70">
              {loading
                ? <><Loader2 className="w-4 h-4 animate-spin" /> Adding…</>
                : <><Plus className="w-4 h-4" /> Add Student</>
              }
            </motion.button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}

// ── Bulk Import Modal ──────────────────────────────────────────

interface BulkImportModalProps {
  onClose: () => void;
  onImported: () => void;
}

function BulkImportModal({ onClose, onImported }: BulkImportModalProps) {
  const [file,       setFile]       = useState<File | null>(null);
  const [preview,    setPreview]    = useState<any[]>([]);
  const [isDragOver, setDragOver]   = useState(false);
  const [error,      setError]      = useState('');
  const [loading,    setLoading]    = useState(false);
  const fileInputRef                = useRef<HTMLInputElement>(null);

  const TEMPLATE_CSV =
    `username,email,department,semester\nalice_johnson,alice@gmail.com,Computer Science,1\nbob_smith,bob@gmail.com,Engineering,2`;

  const downloadTemplate = () => {
    const blob = new Blob([TEMPLATE_CSV], { type: 'text/csv' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'student-import-template.csv';
    a.click();
  };

  const parseCSV = (text: string) => {
    const lines = text.trim().split('\n').filter(l => l.trim());
    if (lines.length < 2) throw new Error('File must have at least one data row');
    const headers   = lines[0].split(',').map(h => h.trim().toLowerCase());
    const emailIdx  = headers.indexOf('email');
    const nameIdx   = headers.indexOf('username');
    const deptIdx   = headers.indexOf('department');
    const semIdx    = headers.indexOf('semester');
    if (emailIdx === -1) throw new Error('Missing "email" column');
    return lines.slice(1).map(line => {
      const cols = line.split(',').map(c => c.trim().replace(/^"|"$/g, ''));
      return {
        email:      cols[emailIdx] || '',
        username:   cols[nameIdx]  || '',
        department: cols[deptIdx]  || 'Computer Science',
        semester:   Number(cols[semIdx]) || 1,
      };
    }).filter(u => u.email);
  };

  const handleFile = (f: File) => {
    setError('');
    if (!f.name.match(/\.(csv)$/i)) { setError('Please upload a .csv file'); return; }
    setFile(f);
    const reader = new FileReader();
    reader.onload = e => {
      try {
        const rows = parseCSV(e.target?.result as string);
        if (!rows.length) { setError('No valid rows found'); return; }
        setPreview(rows);
      } catch (err: any) { setError(err.message); }
    };
    reader.readAsText(f);
  };

  const handleImport = async () => {
    if (!preview.length) return;
    setLoading(true);
    let success = 0;
    let failed  = 0;

    for (const row of preview) {
      try {
        // Add each student to the whitelist
        await api.post('/admin/students/', {
          email:      row.email.toLowerCase(),
          semester:   row.semester,
          department: row.department,
          full_name:  row.username,
        });
        success++;
      } catch {
        failed++;
      }
    }

    if (success > 0) toast.success(`${success} student${success > 1 ? 's' : ''} added to whitelist`);
    if (failed  > 0) toast.error(`${failed} row${failed > 1 ? 's' : ''} failed (duplicate emails?)`);
    setLoading(false);
    onImported();
    onClose();
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}>
      <motion.div initial={{ opacity: 0, scale: 0.93, y: 24 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.93 }} transition={{ type: 'spring', stiffness: 340, damping: 28 }}
        onClick={e => e.stopPropagation()}
        className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">

        <div className="p-6 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between sticky top-0 bg-white dark:bg-slate-800 z-10 rounded-t-2xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-green-500 to-cyan-500 flex items-center justify-center shadow-md">
              <FileSpreadsheet className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Bulk Import Students</h2>
              <p className="text-slate-500 text-xs">Adds emails to whitelist so they can register</p>
            </div>
          </div>
          <button onClick={onClose} className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 flex items-center justify-center transition-colors">
            <X className="w-4 h-4 text-slate-600 dark:text-slate-400" />
          </button>
        </div>

        <div className="p-6 space-y-5">
          {/* Template */}
          <div className="flex items-center justify-between p-4 bg-blue-50 dark:bg-blue-500/10 rounded-xl border border-blue-200 dark:border-blue-500/20">
            <div>
              <p className="text-blue-700 dark:text-blue-400 text-sm font-medium">Need a template?</p>
              <p className="text-blue-600 dark:text-blue-500 text-xs">Columns: username, email, department, semester</p>
            </div>
            <button onClick={downloadTemplate}
              className="flex items-center gap-2 px-4 py-2 bg-blue-500 text-white rounded-lg text-sm font-medium hover:bg-blue-600 transition-colors">
              <Download className="w-4 h-4" /> Template
            </button>
          </div>

          {/* Drop zone */}
          <div
            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={e => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-all ${
              isDragOver ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-500/10 scale-[1.01]' :
              file       ? 'border-green-500 bg-green-50 dark:bg-green-500/10' :
              error      ? 'border-red-400 bg-red-50/30 dark:bg-red-500/5' :
              'border-slate-300 dark:border-slate-600 hover:border-cyan-400 dark:hover:border-cyan-500/50 hover:bg-slate-50 dark:hover:bg-slate-800/50'
            }`}>
            <input ref={fileInputRef} type="file" accept=".csv" className="hidden"
              onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); }} />
            {file ? (
              <div className="flex items-center justify-center gap-3">
                <CheckCircle2 className="w-7 h-7 text-green-500 flex-shrink-0" />
                <div className="text-left">
                  <p className="text-slate-900 dark:text-slate-100 font-medium truncate max-w-[260px]">{file.name}</p>
                  <p className="text-slate-500 text-xs">{preview.length} students detected</p>
                </div>
                <button type="button" onClick={e => { e.stopPropagation(); setFile(null); setPreview([]); setError(''); }}
                  className="ml-2 text-slate-400 hover:text-red-400 transition-colors p-1">
                  <X className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <>
                <FileSpreadsheet className="w-10 h-10 mx-auto mb-2 text-slate-400" />
                <p className="text-slate-600 dark:text-slate-400 text-sm">
                  <span className="text-cyan-500 font-medium">Click to upload</span> or drag & drop
                </p>
                <p className="text-slate-400 text-xs mt-1">.csv only</p>
              </>
            )}
          </div>

          {error && (
            <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }}
              className="text-red-400 text-sm flex items-center gap-2 px-4 py-3 bg-red-50 dark:bg-red-500/10 rounded-lg border border-red-200 dark:border-red-500/20">
              <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
            </motion.p>
          )}

          {/* Preview */}
          {preview.length > 0 && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <p className="text-slate-700 dark:text-slate-300 text-sm font-medium flex items-center gap-1.5 mb-2">
                <Eye className="w-4 h-4 text-cyan-500" /> Preview ({preview.length} students)
              </p>
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 overflow-hidden">
                <div className="overflow-x-auto max-h-48 overflow-y-auto">
                  <table className="w-full text-sm">
                    <thead className="bg-slate-50 dark:bg-slate-900/60 sticky top-0">
                      <tr>
                        {['Username','Email','Department','Semester'].map(h => (
                          <th key={h} className="text-left p-3 text-slate-500 dark:text-slate-400 font-medium text-xs">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {preview.map((u, i) => (
                        <tr key={i} className="border-t border-slate-100 dark:border-slate-700/50">
                          <td className="p-3 text-slate-800 dark:text-slate-200 font-medium">{u.username}</td>
                          <td className="p-3 text-slate-500 dark:text-slate-400">{u.email}</td>
                          <td className="p-3 text-slate-500 dark:text-slate-400">{u.department}</td>
                          <td className="p-3 text-slate-500 dark:text-slate-400">Sem {u.semester}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </motion.div>
          )}

          <div className="flex gap-3">
            <button onClick={onClose} disabled={loading}
              className="flex-1 px-4 py-2.5 bg-slate-100 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors font-medium disabled:opacity-50">
              Cancel
            </button>
            <motion.button whileHover={{ scale: preview.length && !loading ? 1.02 : 1 }} whileTap={{ scale: 0.97 }}
              onClick={handleImport} disabled={!preview.length || loading}
              className="flex-1 px-4 py-2.5 bg-gradient-to-r from-green-500 to-cyan-500 text-white rounded-lg font-medium shadow-md flex items-center justify-center gap-2 transition-all disabled:opacity-50 disabled:cursor-not-allowed">
              {loading
                ? <><Loader2 className="w-4 h-4 animate-spin" /> Importing…</>
                : <><Upload className="w-4 h-4" /> Import {preview.length > 0 ? `${preview.length} Students` : ''}</>
              }
            </motion.button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ── Delete Confirm Modal ───────────────────────────────────────

function DeleteUserModal({
  user, onCancel, onConfirm, loading,
}: {
  user: UserRecord;
  onCancel: () => void;
  onConfirm: () => void;
  loading: boolean;
}) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onCancel}>
      <motion.div initial={{ opacity: 0, scale: 0.93, y: 16 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.93 }} transition={{ type: 'spring', stiffness: 360, damping: 28 }}
        onClick={e => e.stopPropagation()}
        className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
        <div className="h-1.5 bg-gradient-to-r from-red-500 to-rose-500" />
        <div className="p-6 text-center">
          <div className="w-14 h-14 rounded-2xl bg-red-100 dark:bg-red-500/15 flex items-center justify-center mx-auto mb-4">
            <Trash2 className="w-7 h-7 text-red-500" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-1">Delete User?</h3>
          <p className="text-slate-500 dark:text-slate-400 text-sm mb-6">
            Remove <span className="font-medium text-slate-700 dark:text-slate-200">{user.username}</span> permanently?
            This cannot be undone.
          </p>
          <div className="flex gap-3">
            <button onClick={onCancel} disabled={loading}
              className="flex-1 px-4 py-2.5 bg-slate-100 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors disabled:opacity-50">
              Cancel
            </button>
            <motion.button whileHover={{ scale: 1.03, boxShadow: '0 6px 20px rgba(239,68,68,0.35)' }}
              whileTap={{ scale: 0.97 }} onClick={onConfirm} disabled={loading}
              className="flex-1 px-4 py-2.5 bg-gradient-to-r from-red-500 to-rose-500 text-white rounded-lg font-medium shadow-md flex items-center justify-center gap-2 transition-all disabled:opacity-70">
              {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Deleting…</> : 'Delete'}
            </motion.button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ── Main Component ─────────────────────────────────────────────

export default function AdminUserManagement() {
  const [users,         setUsers]         = useState<UserRecord[]>([]);
  const [loading,       setLoading]       = useState(true);
  const [search,        setSearch]        = useState('');
  const [filterRole,    setFilterRole]    = useState<'all' | 'student' | 'admin'>('all');
  const [filterStatus,  setFilterStatus]  = useState<'all' | 'active' | 'suspended'>('all');
  const [showAddModal,  setShowAddModal]  = useState(false);
  const [showImport,    setShowImport]    = useState(false);
  const [deletingUser,  setDeletingUser]  = useState<UserRecord | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [toggleLoading, setToggleLoading] = useState<number | null>(null);

  // ── Fetch all users from /api/users/ ──────────────────────────
  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const { data } = await api.get<APIUser[]>('/users/');
      const mapped: UserRecord[] = data.map(u => ({
        id:         u.id,
        username:   u.username,
        email:      u.email,
        role:       u.role,
        is_active:  u.is_active ?? true,
        created_at: u.created_at,
      }));
      setUsers(mapped);
    } catch {
      toast.error('Failed to load users.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchUsers(); }, [fetchUsers]);

  // ── Toggle active / suspended ─────────────────────────────────
  // For students: uses /api/admin/students/<whitelist_id>/toggle/
  // BUT we only have the User id here, not the whitelist id.
  // So we use PATCH /api/users/<id>/ with is_active toggle via
  // a direct User deactivation approach.
  // Django UserDetailView accepts is_active as a PATCH field.
  const handleToggleStatus = async (user: UserRecord) => {
    setToggleLoading(user.id);
    try {
      await api.patch(`/users/${user.id}/`, {
        is_active: !user.is_active,
      });
      setUsers(prev =>
        prev.map(u => u.id === user.id ? { ...u, is_active: !u.is_active } : u)
      );
      toast.success(`${user.username} ${!user.is_active ? 'activated' : 'suspended'}`);
    } catch {
      toast.error('Failed to update status.');
    } finally {
      setToggleLoading(null);
    }
  };

  // ── Change role ───────────────────────────────────────────────
  const handleChangeRole = async (user: UserRecord, role: 'student' | 'admin') => {
    try {
      await api.patch(`/users/${user.id}/`, { role });
      setUsers(prev => prev.map(u => u.id === user.id ? { ...u, role } : u));
      toast.success(`${user.username} is now ${role}`);
    } catch {
      toast.error('Failed to update role.');
    }
  };

  // ── Delete user ───────────────────────────────────────────────
  const handleDelete = async () => {
    if (!deletingUser) return;
    setDeleteLoading(true);
    try {
      await api.delete(`/users/${deletingUser.id}/`);
      setUsers(prev => prev.filter(u => u.id !== deletingUser.id));
      toast.success(`${deletingUser.username} removed`);
      setDeletingUser(null);
    } catch {
      toast.error('Failed to delete user.');
    } finally {
      setDeleteLoading(false);
    }
  };

  // ── Filter ────────────────────────────────────────────────────
  const filtered = users.filter(u => {
    const q           = search.toLowerCase();
    const matchSearch = !q || u.username.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
    const matchRole   = filterRole   === 'all' || u.role === filterRole;
    const matchStatus = filterStatus === 'all' ||
      (filterStatus === 'active'    &&  u.is_active) ||
      (filterStatus === 'suspended' && !u.is_active);
    return matchSearch && matchRole && matchStatus;
  });

  // ── Render ────────────────────────────────────────────────────
  return (
    <div className="space-y-6">

      {/* Header row */}
      <div className="flex flex-col sm:flex-row gap-3 flex-wrap">

        {/* Search */}
        <div className="flex-1 relative min-w-[200px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
          <input type="text" value={search} onChange={e => setSearch(e.target.value)}
            placeholder="Search by username or email…"
            className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 rounded-xl pl-10 pr-4 py-3 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all" />
        </div>

        {/* Role filter */}
        <div className="relative">
          <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <select value={filterRole} onChange={e => setFilterRole(e.target.value as any)}
            className="pl-9 pr-8 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 rounded-xl text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 appearance-none transition-all">
            <option value="all">All Roles</option>
            <option value="student">Students</option>
            <option value="admin">Admins</option>
          </select>
          <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
        </div>

        {/* Status filter */}
        <div className="relative">
          <select value={filterStatus} onChange={e => setFilterStatus(e.target.value as any)}
            className="px-4 pr-8 py-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 rounded-xl text-slate-700 dark:text-slate-300 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 appearance-none transition-all">
            <option value="all">All Status</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
          <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
        </div>

        {/* Refresh */}
        <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
          onClick={fetchUsers} disabled={loading}
          className="p-3 bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 rounded-xl text-slate-500 hover:text-slate-700 dark:hover:text-slate-200 transition-all disabled:opacity-50">
          <RefreshCw className={`w-5 h-5 ${loading ? 'animate-spin' : ''}`} />
        </motion.button>

        {/* Import */}
        <motion.button whileHover={{ scale: 1.03, boxShadow: '0 8px 24px rgba(34,197,94,0.25)' }} whileTap={{ scale: 0.97 }}
          onClick={() => setShowImport(true)}
          className="px-5 py-3 bg-gradient-to-r from-green-500 to-cyan-500 text-white rounded-xl shadow-lg flex items-center gap-2 font-medium transition-all whitespace-nowrap">
          <FileSpreadsheet className="w-5 h-5" /> Import
        </motion.button>

        {/* Add User */}
        <motion.button whileHover={{ scale: 1.03, boxShadow: '0 8px 24px rgba(6,182,212,0.28)' }} whileTap={{ scale: 0.97 }}
          onClick={() => setShowAddModal(true)}
          className="px-5 py-3 bg-gradient-to-r from-cyan-500 to-purple-500 text-white rounded-xl shadow-lg flex items-center gap-2 font-medium transition-all whitespace-nowrap">
          <Plus className="w-5 h-5" /> Add User
        </motion.button>
      </div>

      {/* Results count */}
      {(search || filterRole !== 'all' || filterStatus !== 'all') && !loading && (
        <p className="text-slate-500 text-sm">
          Showing {filtered.length} of {users.length} users
        </p>
      )}

      {/* Table */}
      <div className="bg-white dark:bg-slate-800/50 backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-2xl overflow-hidden shadow-sm">

        {loading ? (
          <div className="flex items-center justify-center py-20 gap-3 text-slate-400">
            <Loader2 className="w-8 h-8 animate-spin text-cyan-500" />
            <span className="text-sm">Loading users…</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="text-center py-20 text-slate-400">
            <UserX className="w-10 h-10 mx-auto mb-3 opacity-40" />
            <p className="font-medium">No users found</p>
            <p className="text-sm mt-1">Try adjusting your filters</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-700/50 bg-slate-50 dark:bg-slate-900/30">
                  {['User', 'Email', 'Role', 'Status', 'Joined', 'Actions'].map(h => (
                    <th key={h} className="text-left p-4 text-slate-500 dark:text-slate-400 text-xs font-semibold uppercase tracking-wide">{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <AnimatePresence>
                  {filtered.map(u => (
                    <motion.tr key={u.id} layout
                      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                      className={`border-b border-slate-100 dark:border-slate-700/30 hover:bg-slate-50 dark:hover:bg-slate-700/20 transition-colors group ${!u.is_active ? 'opacity-60' : ''}`}
                    >
                      {/* User */}
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-cyan-500 to-purple-500 flex items-center justify-center text-white text-sm font-semibold flex-shrink-0">
                            {u.username[0]?.toUpperCase()}
                          </div>
                          <span className="text-slate-900 dark:text-slate-100 text-sm font-medium">{u.username}</span>
                        </div>
                      </td>

                      {/* Email */}
                      <td className="p-4 text-slate-500 dark:text-slate-400 text-sm">{u.email}</td>

                      {/* Role — live PATCH on change */}
                      <td className="p-4">
                        <select value={u.role}
                          onChange={e => handleChangeRole(u, e.target.value as 'student' | 'admin')}
                          className="bg-slate-50 dark:bg-slate-700/50 border border-slate-200 dark:border-slate-600/50 rounded-lg px-2.5 py-1.5 text-slate-700 dark:text-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/40 cursor-pointer transition-all hover:bg-slate-100 dark:hover:bg-slate-700">
                          <option value="student">Student</option>
                          <option value="admin">Admin</option>
                        </select>
                      </td>

                      {/* Status toggle */}
                      <td className="p-4">
                        {toggleLoading === u.id ? (
                          <Loader2 className="w-4 h-4 animate-spin text-cyan-500" />
                        ) : (
                          <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                            onClick={() => handleToggleStatus(u)}
                            className={`px-3 py-1.5 rounded-full text-xs flex items-center gap-1.5 font-medium cursor-pointer transition-all ${
                              u.is_active
                                ? 'bg-green-50 dark:bg-green-500/20 text-green-600 dark:text-green-400 hover:bg-green-100 border border-green-200 dark:border-green-500/30'
                                : 'bg-red-50 dark:bg-red-500/20 text-red-500 dark:text-red-400 hover:bg-red-100 border border-red-200 dark:border-red-500/30'
                            }`}>
                            {u.is_active
                              ? <><CheckCircle2 className="w-3 h-3" /> Active</>
                              : <><XCircle      className="w-3 h-3" /> Suspended</>
                            }
                          </motion.button>
                        )}
                      </td>

                      {/* Joined */}
                      <td className="p-4 text-slate-500 text-sm">
                        {new Date(u.created_at).toLocaleDateString()}
                      </td>

                      {/* Delete */}
                      <td className="p-4">
                        <div className="opacity-60 group-hover:opacity-100 transition-opacity">
                          <motion.button whileHover={{ scale: 1.12 }} whileTap={{ scale: 0.9 }}
                            onClick={() => setDeletingUser(u)}
                            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors">
                            <Trash2 className="w-4 h-4" />
                          </motion.button>
                        </div>
                      </td>
                    </motion.tr>
                  ))}
                </AnimatePresence>
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modals */}
      <AnimatePresence>
        {showAddModal && (
          <AddUserModal key="add" onClose={() => setShowAddModal(false)} onAdded={fetchUsers} />
        )}
        {showImport && (
          <BulkImportModal key="import" onClose={() => setShowImport(false)} onImported={fetchUsers} />
        )}
        {deletingUser && (
          <DeleteUserModal key="delete" user={deletingUser}
            onCancel={() => setDeletingUser(null)}
            onConfirm={handleDelete}
            loading={deleteLoading}
          />
        )}
      </AnimatePresence>
    </div>
  );
}