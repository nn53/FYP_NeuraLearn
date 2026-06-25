// src/app/components/Profile.tsx
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  User, Mail, BookOpen, Award, GraduationCap,
  Lock, Shield, Key, X, Edit3, Save, Camera,
  AlertCircle, CheckCircle2, Loader2, Hash, RefreshCw,
} from "lucide-react";
import { useAuthStore } from "../../store/authStore";
import { useStudentStore } from "../../store/studentStore";
import api from "../../lib/axios";

// ─────────────────────────────────────────────────────────────
// Password Modal
// ─────────────────────────────────────────────────────────────
function PasswordModal({ userId, onClose }: { userId: number; onClose: () => void }) {
  const [fields,  setFields]  = useState({ current: "", next: "", confirm: "" });
  const [error,   setError]   = useState("");
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (fields.next.length < 8)         { setError("Password must be at least 8 characters."); return; }
    if (fields.next !== fields.confirm) { setError("Passwords do not match."); return; }
    setLoading(true);
    try {
      await api.patch(`/users/${userId}/`, {
        current_password: fields.current,
        password:         fields.next,
      });
      setSuccess(true);
      setTimeout(onClose, 1400);
    } catch (err: any) {
      const data = err.response?.data;
      if (data?.current_password) setError(Array.isArray(data.current_password) ? data.current_password[0] : data.current_password);
      else if (data?.password)    setError(Array.isArray(data.password) ? data.password[0] : data.password);
      else                        setError("Failed to update password. Please try again.");
    } finally { setLoading(false); }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <motion.div
        initial={{ scale: 0.92, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.92, opacity: 0 }}
        className="bg-slate-900 border border-slate-700/60 rounded-2xl p-8 w-full max-w-md shadow-2xl"
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-slate-100 text-lg font-semibold flex items-center gap-2">
            <Key className="w-5 h-5 text-cyan-400" /> Change Password
          </h3>
          <button onClick={onClose} className="text-slate-500 hover:text-slate-300 transition-colors">
            <X className="w-5 h-5" />
          </button>
        </div>
        {success ? (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
            className="flex flex-col items-center gap-3 py-6 text-green-400">
            <CheckCircle2 className="w-10 h-10" />
            <p className="font-medium">Password updated successfully!</p>
          </motion.div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            {[
              { label: "Current Password", key: "current" },
              { label: "New Password",     key: "next"    },
              { label: "Confirm Password", key: "confirm" },
            ].map(({ label, key }) => (
              <div key={key}>
                <label className="text-slate-400 text-sm mb-1.5 block">{label}</label>
                <input
                  type="password"
                  value={(fields as any)[key]}
                  onChange={(e) => setFields((f) => ({ ...f, [key]: e.target.value }))}
                  className="w-full bg-slate-800/60 border border-slate-600/50 rounded-lg px-4 py-2.5 text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all"
                />
              </div>
            ))}
            {error && (
              <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                className="text-red-400 text-sm flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" /> {error}
              </motion.p>
            )}
            <motion.button
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
              type="submit" disabled={loading}
              className="w-full py-2.5 bg-gradient-to-r from-cyan-500 to-purple-500 text-white rounded-lg font-medium shadow-md transition-all mt-2 flex items-center justify-center gap-2 disabled:opacity-60"
            >
              {loading ? <><Loader2 className="w-4 h-4 animate-spin" /> Updating…</> : "Update Password"}
            </motion.button>
          </form>
        )}
      </motion.div>
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────
// Constants
// ─────────────────────────────────────────────────────────────
const ACHIEVEMENTS = [
  { icon: "🏆", name: "First Login",      description: "Signed in for the first time"   },
  { icon: "📚", name: "Knowledge Seeker", description: "Completed your first summary"    },
  { icon: "🧠", name: "Quiz Master",      description: "Scored 100% on a quiz"           },
  { icon: "⚡", name: "Speed Learner",    description: "Studied 3 days in a row"         },
];

const SEMESTERS   = [1, 2, 3, 4, 5, 6, 7, 8];
const DEPARTMENTS = [
  "Computer Science", "Software Engineering",
];

// ─────────────────────────────────────────────────────────────
// Main Profile Component
// ─────────────────────────────────────────────────────────────
export default function Profile() {
  const { user, setUser }                               = useAuthStore();
  const { myProfile, loading, error, fetchMyProfile,
          updateMyProfile }                             = useStudentStore();

  const [isEditing,         setIsEditing]        = useState(false);
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [saveError,         setSaveError]         = useState("");
  const [saveLoading,       setSaveLoading]       = useState(false);
  const [saveSuccess,       setSaveSuccess]       = useState(false);

  // Editable fields
  const [editName,     setEditName]     = useState(user?.username ?? "");
  const [editEmail,    setEditEmail]    = useState(user?.email    ?? "");
  const [editDept,     setEditDept]     = useState("");
  const [editSemester, setEditSemester] = useState<number | "">("");
  const [editRoll,     setEditRoll]     = useState("");

  // ── Avatar: ref-based file input, base64 preview ─────────
  const fileInputRef                          = useRef<HTMLInputElement>(null);
  const [avatarPreview, setAvatarPreview]     = useState<string | null>(null);
  const [avatarFile,    setAvatarFile]        = useState<File | null>(null);

  // ── Fetch on mount ────────────────────────────────────────
  useEffect(() => {
    fetchMyProfile();
  }, [fetchMyProfile]);

  // ── Sync store → local state ──────────────────────────────
  useEffect(() => {
    if (myProfile) {
      setEditDept(myProfile.department  ?? "");
      setEditSemester(myProfile.semester ?? "");
      setEditRoll(myProfile.roll_number  ?? "");
    }
  }, [myProfile]);

  useEffect(() => {
    setEditName(user?.username ?? "");
    setEditEmail(user?.email   ?? "");
  }, [user]);

  // ── Avatar pick ───────────────────────────────────────────
  function handleAvatarPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setAvatarFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => setAvatarPreview(ev.target?.result as string);
    reader.readAsDataURL(file);
  }

  // ── Cancel ────────────────────────────────────────────────
  function handleCancel() {
    setEditName(user?.username          ?? "");
    setEditEmail(user?.email            ?? "");
    setEditDept(myProfile?.department   ?? "");
    setEditSemester(myProfile?.semester ?? "");
    setEditRoll(myProfile?.roll_number  ?? "");
    setAvatarPreview(null);
    setAvatarFile(null);
    setSaveError("");
    setIsEditing(false);
  }

  // ── Save ──────────────────────────────────────────────────
  async function handleSave() {
    if (!myProfile || !user) return;
    setSaveLoading(true);
    setSaveError("");
    setSaveSuccess(false);

    try {
      // 1. PATCH user name/email if changed
      if (editName.trim() !== user.username || editEmail.trim() !== user.email) {
        const { data: updatedUser } = await api.patch(`/users/${user.id}/`, {
          username: editName.trim(),
          email:    editEmail.trim(),
        });
        setUser({ ...user, username: updatedUser.username, email: updatedUser.email });
      }

      // 2. Upload avatar if a new file was picked
      if (avatarFile) {
        const form = new FormData();
        form.append("avatar", avatarFile);
        await api.patch(`/users/${user.id}/`, form, {
          headers: { "Content-Type": "multipart/form-data" },
        });
        setAvatarFile(null);
      }

      // 3. Update student profile
      await updateMyProfile({
        department:  editDept,
        semester:    editSemester === "" ? myProfile.semester : Number(editSemester),
        roll_number: editRoll.trim(),
      });

      setSaveSuccess(true);
      setIsEditing(false);
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch (err: any) {
      const data = err.response?.data;
      if (data?.email)         setSaveError(Array.isArray(data.email)    ? data.email[0]    : data.email);
      else if (data?.username) setSaveError(Array.isArray(data.username) ? data.username[0] : data.username);
      else if (data?.detail)   setSaveError(data.detail);
      else                     setSaveError("Failed to save changes. Please try again.");
    } finally {
      setSaveLoading(false);
    }
  }

  // ── Derived ───────────────────────────────────────────────
  const displayName  = user?.username ?? "Student";
  const displayEmail = user?.email    ?? "";
  const initials     = displayName.split(" ").map((w: string) => w[0]).join("").toUpperCase().slice(0, 2);
  const avatarSrc    = avatarPreview ?? (user as any)?.avatar ?? null;

  if (loading && !myProfile) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 flex items-center justify-center">
        <div className="flex flex-col items-center gap-4 text-slate-400">
          <Loader2 className="w-10 h-10 animate-spin text-cyan-400" />
          <p>Loading your profile…</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 p-6 md:p-10">
      <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} className="max-w-3xl mx-auto">

        {/* Banners */}
        <AnimatePresence>
          {error && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="mb-4 px-4 py-3 bg-red-500/10 border border-red-500/30 rounded-xl text-red-400 text-sm flex items-center gap-2">
              <AlertCircle className="w-4 h-4 flex-shrink-0" /> {error}
              <button onClick={() => user?.id && fetchMyProfile(user.id)}
                className="ml-auto flex items-center gap-1 hover:text-red-300 transition-colors text-xs">
                <RefreshCw className="w-3.5 h-3.5" /> Retry
              </button>
            </motion.div>
          )}
        </AnimatePresence>
        <AnimatePresence>
          {saveSuccess && (
            <motion.div initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="mb-4 px-4 py-3 bg-green-500/10 border border-green-500/30 rounded-xl text-green-400 text-sm flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" /> Profile updated successfully!
            </motion.div>
          )}
        </AnimatePresence>

        {/* ══════════════════════════════════════════════════
            SINGLE CARD — hero + personal info merged
        ══════════════════════════════════════════════════ */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-xl p-8 mb-6">

          {/* ── Avatar + name + actions row ── */}
          <div className="flex flex-col sm:flex-row items-center sm:items-start gap-6 mb-8">

            {/* Avatar — camera always accessible */}
            <div className="relative flex-shrink-0 group">
              <div className="w-24 h-24 rounded-2xl overflow-hidden bg-gradient-to-br from-cyan-500 to-purple-600 flex items-center justify-center shadow-lg">
                {avatarSrc
                  ? <img src={avatarSrc} alt="avatar" className="w-full h-full object-cover" />
                  : <span className="text-white text-3xl font-bold">{initials}</span>
                }
              </div>

              {/* Hover overlay (desktop) */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="absolute inset-0 rounded-2xl bg-black/50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
              >
                <Camera className="w-6 h-6 text-white" />
              </div>

              {/* Always-visible badge (mobile) */}
              <div
                onClick={() => fileInputRef.current?.click()}
                className="absolute -bottom-2 -right-2 w-7 h-7 bg-cyan-500 hover:bg-cyan-400 rounded-full flex items-center justify-center cursor-pointer shadow-lg transition-colors"
              >
                <Camera className="w-3.5 h-3.5 text-white" />
              </div>

              {/* Unsaved indicator */}
              {avatarFile && (
                <span className="absolute -top-1.5 -right-1.5 w-3.5 h-3.5 bg-amber-400 rounded-full border-2 border-slate-800 animate-pulse" />
              )}

              <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarPick} />
            </div>

            {/* Name / email / badges */}
            <div className="flex-1 text-center sm:text-left">
              {isEditing ? (
                <input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="text-2xl font-bold bg-transparent border-b border-slate-600 text-slate-100 focus:outline-none focus:border-cyan-500 mb-1 w-full sm:w-auto transition-colors"
                />
              ) : (
                <h1 className="text-2xl font-bold text-slate-100 mb-1">{displayName}</h1>
              )}
              <p className="text-slate-400 text-sm">{displayEmail}</p>
              <div className="flex items-center justify-center sm:justify-start gap-2 mt-2 flex-wrap">
                {myProfile?.semester && (
                  <span className="px-3 py-0.5 bg-cyan-500/10 border border-cyan-500/20 rounded-full text-cyan-400 text-xs">
                    Semester {myProfile.semester}
                  </span>
                )}
                {user?.role && (
                  <span className="px-3 py-0.5 bg-purple-500/10 border border-purple-500/20 rounded-full text-purple-400 text-xs capitalize">
                    {user.role}
                  </span>
                )}
                {myProfile?.roll_number && (
                  <span className="px-3 py-0.5 bg-slate-700/60 border border-slate-600/30 rounded-full text-slate-400 text-xs">
                    #{myProfile.roll_number}
                  </span>
                )}
              </div>
            </div>

            {/* Actions */}
            <div className="flex gap-3 flex-wrap justify-center sm:justify-end">
              {isEditing ? (
                <>
                  <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }} onClick={handleCancel}
                    className="px-4 py-2 bg-slate-700/60 text-slate-300 border border-slate-600/50 rounded-lg hover:border-slate-500 text-sm transition-all">
                    Cancel
                  </motion.button>
                  <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                    onClick={handleSave} disabled={saveLoading}
                    className="px-4 py-2 bg-gradient-to-r from-cyan-500 to-purple-500 text-white rounded-lg flex items-center gap-2 shadow-md text-sm disabled:opacity-60">
                    {saveLoading
                      ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</>
                      : <><Save className="w-4 h-4" /> Save</>}
                  </motion.button>
                </>
              ) : (
                <>
                  <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                    onClick={() => setIsEditing(true)}
                    className="px-4 py-2 bg-slate-700/60 text-slate-300 border border-slate-600/50 rounded-lg hover:border-cyan-500/40 hover:text-cyan-400 flex items-center gap-2 text-sm transition-all">
                    <Edit3 className="w-4 h-4" /> Edit
                  </motion.button>
                  <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
                    onClick={() => setShowPasswordModal(true)}
                    className="px-4 py-2 bg-slate-700/60 text-slate-300 border border-slate-600/50 rounded-lg hover:border-cyan-500/40 hover:text-cyan-400 flex items-center gap-2 text-sm transition-all">
                    <Key className="w-4 h-4" /> Change Password
                  </motion.button>
                </>
              )}
            </div>
          </div>

          {/* Save error */}
          <AnimatePresence>
            {saveError && (
              <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                className="mb-5 text-red-400 text-sm flex items-center gap-1.5">
                <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" /> {saveError}
              </motion.p>
            )}
          </AnimatePresence>

          {/* ── Divider ── */}
          <div className="border-t border-slate-700/40 mb-6" />

          {/* ── Divider ── */}
          <AnimatePresence mode="wait">
            {isEditing ? (
              <motion.div key="edit"
                initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
                className="grid grid-cols-1 md:grid-cols-2 gap-5">

                <div>
                  <label className="text-slate-400 text-sm mb-1.5 block">Email Address</label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input type="email" value={editEmail} onChange={(e) => setEditEmail(e.target.value)}
                      className="w-full bg-slate-900/50 border border-slate-600/50 rounded-lg pl-10 pr-4 py-2.5 text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all" />
                  </div>
                </div>

                <div>
                  <label className="text-slate-400 text-sm mb-1.5 block">Department</label>
                  <div className="relative">
                    <BookOpen className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <select value={editDept} onChange={(e) => setEditDept(e.target.value)}
                      className="w-full bg-slate-900/50 border border-slate-600/50 rounded-lg pl-10 pr-4 py-2.5 text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all">
                      <option value="">Select department</option>
                      {DEPARTMENTS.map((d) => <option key={d} value={d}>{d}</option>)}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-slate-400 text-sm mb-1.5 block">Semester</label>
                  <div className="relative">
                    <GraduationCap className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <select value={editSemester} onChange={(e) => setEditSemester(Number(e.target.value))}
                      className="w-full bg-slate-900/50 border border-slate-600/50 rounded-lg pl-10 pr-4 py-2.5 text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all">
                      <option value="">Select semester</option>
                      {SEMESTERS.map((s) => <option key={s} value={s}>Semester {s}</option>)}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="text-slate-400 text-sm mb-1.5 block">Roll Number</label>
                  <div className="relative">
                    <Hash className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500" />
                    <input type="text" value={editRoll} onChange={(e) => setEditRoll(e.target.value)}
                      placeholder="e.g. CS-2024-001"
                      className="w-full bg-slate-900/50 border border-slate-600/50 rounded-lg pl-10 pr-4 py-2.5 text-slate-100 placeholder-slate-600 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all" />
                  </div>
                </div>
              </motion.div>
            ) : (
              <motion.div key="view"
                initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }}
                className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {[
                  { icon: Mail,          color: "text-cyan-400",   label: "Email",       value: displayEmail },
                  { icon: BookOpen,      color: "text-purple-400", label: "Department",  value: myProfile?.department || "—" },
                  { icon: GraduationCap, color: "text-pink-400",   label: "Semester",    value: myProfile?.semester ? `Semester ${myProfile.semester}` : "—" },
                  { icon: Hash,          color: "text-amber-400",  label: "Roll Number", value: myProfile?.roll_number || "—" },
                  { icon: User,          color: "text-green-400",  label: "Username",    value: user?.username || "—" },
                  { icon: Shield,        color: "text-rose-400",   label: "Role",        value: user?.role ? user.role.charAt(0).toUpperCase() + user.role.slice(1) : "—" },
                ].map(({ icon: Icon, color, label, value }) => (
                  <div key={label} className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-slate-700/40 flex items-center justify-center flex-shrink-0">
                      <Icon className={`w-4 h-4 ${color}`} />
                    </div>
                    <div>
                      <p className="text-slate-500 text-xs">{label}</p>
                      <p className="text-slate-200 text-sm">{value}</p>
                    </div>
                  </div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        </motion.div>

        {/* ── Security ── */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
          className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-xl p-8 mb-6">
          <h2 className="text-slate-100 font-semibold mb-6 flex items-center gap-2">
            <Lock className="w-5 h-5 text-cyan-400" /> Security
          </h2>
          <div className="flex items-center justify-between p-4 bg-slate-900/40 rounded-xl border border-slate-700/40">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-slate-700/60 flex items-center justify-center">
                <Key className="w-5 h-5 text-slate-400" />
              </div>
              <div>
                <p className="text-slate-200 text-sm font-medium">Password</p>
                <p className="text-slate-500 text-xs">Keep your account secure with a strong password</p>
              </div>
            </div>
            <motion.button
              whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
              onClick={() => setShowPasswordModal(true)}
              className="px-5 py-2 bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 rounded-lg hover:bg-cyan-500/30 transition-all text-sm flex items-center gap-2">
              <Shield className="w-4 h-4" /> Change
            </motion.button>
          </div>
        </motion.div>

        {/* ── Account metadata ── */}
        {myProfile && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-xl p-8 mb-6">
            <h2 className="text-slate-100 font-semibold mb-6 flex items-center gap-2">
              <Award className="w-5 h-5 text-cyan-400" /> Account Info
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              {[
                { label: "Profile ID",   value: `#${myProfile.id}` },
                { label: "Member Since", value: new Date(myProfile.created_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) },
                { label: "Last Updated", value: new Date(myProfile.updated_at).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }) },
                { label: "Created By",   value: myProfile.created_by?.username ?? "Self" },
              ].map(({ label, value }) => (
                <div key={label} className="flex justify-between py-2 border-b border-slate-700/30 last:border-0">
                  <span className="text-slate-500">{label}</span>
                  <span className="text-slate-300">{value}</span>
                </div>
              ))}
            </div>
          </motion.div>
        )}

        {/* ── Achievements ── */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
          className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-xl p-8">
          <h2 className="text-slate-100 font-semibold mb-6">Achievements</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {ACHIEVEMENTS.map((a, i) => (
              <motion.div key={i}
                initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.35 + i * 0.08 }}
                whileHover={{ scale: 1.02 }}
                className="flex items-center gap-4 p-4 rounded-lg bg-gradient-to-br from-slate-900/50 to-slate-800/50 border border-slate-700/30 hover:border-cyan-500/30 transition-all">
                <div className="text-3xl">{a.icon}</div>
                <div>
                  <h3 className="text-slate-200 text-sm font-medium">{a.name}</h3>
                  <p className="text-slate-500 text-xs">{a.description}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </motion.div>

      </motion.div>

      <AnimatePresence>
        {showPasswordModal && user && (
          <PasswordModal key="pw-modal" userId={user.id} onClose={() => setShowPasswordModal(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}