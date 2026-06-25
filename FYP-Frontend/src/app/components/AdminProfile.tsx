// src/app/components/AdminProfile.tsx
import api from "../../lib/axios";
import { useState, useRef, useEffect } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Camera, Mail, User, Shield, Key, Lock, Eye, EyeOff,
  CheckCircle2, X, Save, Edit3, AlertCircle, Settings,
  Calendar, Activity, Users,
} from "lucide-react";
import { toast } from "sonner";
import { useAdminStore } from "../../store/adminStore";
import { useAuthStore } from "../../store/authStore";

// ─── Password Modal ───────────────────────────────────────────────────────────
function PasswordModal({ onClose }: { onClose: () => void }) {
  const { user: authUser } = useAuthStore();

  const [form, setForm]         = useState({ current: "", next: "", confirm: "" });
  const [show, setShow]         = useState({ current: false, next: false, confirm: false });
  const [errors, setErrors]     = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess]   = useState(false);

  const toggle   = (k: keyof typeof show) => setShow((s) => ({ ...s, [k]: !s[k] }));
  const setField = (k: keyof typeof form, v: string) => {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => ({ ...e, [k]: "" }));
  };

  const validate = (): Record<string, string> => {
    const errs: Record<string, string> = {};
    if (!form.current)                  errs.current = "Current password is required";
    if (!form.next)                     errs.next    = "New password is required";
    else if (form.next.length < 8)      errs.next    = "Must be at least 8 characters";
    if (form.next !== form.confirm)     errs.confirm = "Passwords do not match";
    return errs;
  };

  const handleSubmit = async () => {
    const errs = validate();
    if (Object.keys(errs).length) { setErrors(errs); return; }

    setSubmitting(true);
    try {
      await api.patch(`/users/${authUser!.id}/`, {
        current_password: form.current,
        password: form.next,
      });
      setSuccess(true);
      setTimeout(() => { toast.success("Password changed successfully"); onClose(); }, 1400);
    } catch (err: any) {
      const data = err.response?.data;
      if (data?.current_password) {
        setErrors((e) => ({ ...e, current: Array.isArray(data.current_password) ? data.current_password[0] : data.current_password }));
      } else if (data?.password) {
        setErrors((e) => ({ ...e, next: Array.isArray(data.password) ? data.password[0] : data.password }));
      } else {
        setErrors((e) => ({ ...e, current: data?.detail ?? "Failed to change password." }));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const reqs = [
    { label: "At least 8 characters", met: form.next.length >= 8       },
    { label: "Uppercase letter",       met: /[A-Z]/.test(form.next)     },
    { label: "Lowercase letter",       met: /[a-z]/.test(form.next)     },
    { label: "Number",                 met: /[0-9]/.test(form.next)     },
  ];

  const fields = [
    { key: "current" as const, label: "Current Password", placeholder: "Enter current password" },
    { key: "next"    as const, label: "New Password",     placeholder: "Enter new password"     },
    { key: "confirm" as const, label: "Confirm Password", placeholder: "Confirm new password"   },
  ];

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.93, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.93 }}
        transition={{ type: "spring", stiffness: 340, damping: 28 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
      >
        {/* Header */}
        <div className="p-6 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center">
              <Key className="w-5 h-5 text-white" />
            </div>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">Change Password</h2>
          </div>
          <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={onClose}
            className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 flex items-center justify-center transition-colors">
            <X className="w-4 h-4 text-slate-600 dark:text-slate-400" />
          </motion.button>
        </div>

        <AnimatePresence mode="wait">
          {success ? (
            <motion.div key="success" initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="p-10 text-center">
              <motion.div animate={{ scale: [1, 1.15, 1] }} transition={{ duration: 0.5 }}
                className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-500/20 flex items-center justify-center mx-auto mb-4">
                <CheckCircle2 className="w-8 h-8 text-green-500" />
              </motion.div>
              <p className="text-slate-900 dark:text-slate-100 font-semibold">Password Updated!</p>
              <p className="text-slate-500 text-sm mt-1">Closing in a moment…</p>
            </motion.div>
          ) : (
            <motion.div key="form" className="p-6 space-y-4">
              {fields.map(({ key, label, placeholder }) => (
                <div key={key}>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">{label}</label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                    <input
                      type={show[key] ? "text" : "password"}
                      value={form[key]}
                      onChange={(e) => setField(key, e.target.value)}
                      placeholder={placeholder}
                      className={`w-full bg-slate-50 dark:bg-slate-900/50 border ${errors[key] ? "border-red-500" : "border-slate-300 dark:border-slate-600/50"} rounded-lg pl-10 pr-10 py-2.5 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all`}
                    />
                    <button type="button" onClick={() => toggle(key)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-purple-500 transition-colors">
                      {show[key] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  <AnimatePresence>
                    {errors[key] && (
                      <motion.p initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                        className="text-red-400 text-xs mt-1 flex items-center gap-1">
                        <AlertCircle className="w-3 h-3 flex-shrink-0" /> {errors[key]}
                      </motion.p>
                    )}
                  </AnimatePresence>
                </div>
              ))}

              {form.next && (
                <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }}
                  className="bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700/50 rounded-lg p-3">
                  <div className="grid grid-cols-2 gap-1.5">
                    {reqs.map((r) => (
                      <div key={r.label} className="flex items-center gap-1.5">
                        <CheckCircle2 className={`w-3.5 h-3.5 flex-shrink-0 ${r.met ? "text-green-500" : "text-slate-400"}`} />
                        <span className={`text-xs ${r.met ? "text-green-500" : "text-slate-500"}`}>{r.label}</span>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              <div className="flex gap-3 pt-1">
                <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} onClick={onClose}
                  className="flex-1 px-4 py-2.5 bg-slate-100 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
                  Cancel
                </motion.button>
                <motion.button
                  whileHover={!submitting ? { scale: 1.02, boxShadow: "0 6px 20px rgba(168,85,247,0.3)" } : {}}
                  whileTap={!submitting ? { scale: 0.97 } : {}}
                  onClick={handleSubmit} disabled={submitting}
                  className="flex-1 px-4 py-2.5 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg font-medium shadow-md flex items-center justify-center gap-2 transition-all disabled:opacity-60 disabled:cursor-not-allowed">
                  {submitting ? (
                    <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
                    </svg>
                  ) : (
                    <><Shield className="w-4 h-4" /> Update Password</>
                  )}
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.div>
  );
}

// ─── Avatar Upload ────────────────────────────────────────────────────────────
function AvatarUpload({ avatar, name, onAvatarChange }: {
  avatar: string | null;
  name: string;
  onAvatarChange: (s: string) => void;
}) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [dragOver, setDragOver] = useState(false);

  const processFile = (file: File) => {
    if (!file.type.startsWith("image/")) { toast.error("Please upload an image file"); return; }
    const reader = new FileReader();
    reader.onload = (e) => {
      if (e.target?.result) { onAvatarChange(e.target.result as string); toast.success("Profile photo updated"); }
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="relative group w-28 h-28 flex-shrink-0">
      <div className="w-28 h-28 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 p-[3px]">
        <div className="w-full h-full rounded-full overflow-hidden bg-slate-900 flex items-center justify-center">
          {avatar
            ? <img src={avatar} alt={name} className="w-full h-full object-cover" />
            : <span className="text-white text-3xl font-semibold">{name?.[0]?.toUpperCase() || "A"}</span>
          }
        </div>
      </div>

      <motion.div
        initial={false} whileHover={{ opacity: 1 }} style={{ opacity: 0 }}
        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
        onDragLeave={() => setDragOver(false)}
        onDrop={(e) => { e.preventDefault(); setDragOver(false); const f = e.dataTransfer.files[0]; if (f) processFile(f); }}
        onClick={() => fileRef.current?.click()}
        className={`absolute inset-0 rounded-full flex flex-col items-center justify-center cursor-pointer transition-all ${dragOver ? "bg-purple-500/70" : "bg-black/60"}`}
      >
        <Camera className="w-6 h-6 text-white mb-1" />
        <span className="text-white text-xs font-medium">Change</span>
      </motion.div>

      <input ref={fileRef} type="file" accept="image/*" className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) processFile(f); }} />

      <div className="absolute bottom-0.5 right-0.5 w-7 h-7 bg-purple-500 rounded-full flex items-center justify-center border-2 border-slate-900 shadow-lg pointer-events-none">
        <Camera className="w-3.5 h-3.5 text-white" />
      </div>
    </div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
// ✅ No props — reads user directly from useAuthStore
export default function AdminProfile() {
  const { user: authUser, setUser } = useAuthStore();           // ← from store
  const { myProfile, fetchMyProfile, updateMyProfile } = useAdminStore();

  const [isEditing,          setIsEditing]          = useState(false);
  const [showPasswordModal,  setShowPasswordModal]   = useState(false);
  const [saving,             setSaving]              = useState(false);

  // ── Form state — initialised from store user ──────────────────────────────
  const [formData, setFormData] = useState({
    name:       authUser?.username   || "Administrator",
    email:      authUser?.email      || "",
    department: "Administration",
    bio:        "Platform administrator managing the NeuraLearn AI Learning Platform.",
    avatar:     null as string | null,
  });

  // ── Load admin profile on mount ───────────────────────────────────────────
  useEffect(() => {
    if (authUser?.id) fetchMyProfile(authUser.id);
  }, [authUser?.id, fetchMyProfile]);

  // ── Sync form when store user or backend profile changes ──────────────────
  useEffect(() => {
    setFormData((f) => ({
      ...f,
      name:  authUser?.username ?? f.name,
      email: authUser?.email    ?? f.email,
    }));
  }, [authUser]);

  useEffect(() => {
    if (myProfile) {
      setFormData((f) => ({ ...f, department: myProfile.department || f.department }));
    }
  }, [myProfile]);

  const set = (k: string, v: any) => setFormData((f) => ({ ...f, [k]: v }));

  // ── Save ──────────────────────────────────────────────────────────────────
  const handleSave = async () => {
    if (!myProfile) { toast.error("Admin profile not found"); return; }
    setSaving(true);
    try {
      // Update backend admin profile
      await updateMyProfile(myProfile.id, { department: formData.department });

      // Sync name/email back into authStore so the rest of the app stays in sync
      setUser({ ...authUser!, username: formData.name, email: formData.email });

      setIsEditing(false);
      toast.success("Profile saved");
    } catch {
      toast.error("Failed to save profile");
    } finally {
      setSaving(false);
    }
  };

  // ── Cancel — restore from store ───────────────────────────────────────────
  const handleCancel = () => {
    setFormData({
      name:       authUser?.username || "Administrator",
      email:      authUser?.email    || "",
      department: myProfile?.department || "Administration",
      bio:        "Platform administrator managing the NeuraLearn AI Learning Platform.",
      avatar:     formData.avatar,
    });
    setIsEditing(false);
  };

  // ── Avatar change — local state only (extend to API upload if needed) ─────
  const handleAvatarChange = (dataUrl: string) => set("avatar", dataUrl);

  const adminStats = [
    { icon: Users,    label: "Users Managed", value: "2,847", color: "text-purple-400", bg: "bg-purple-500/20" },
    { icon: Activity, label: "Actions Today",  value: "34",    color: "text-pink-400",   bg: "bg-pink-500/20"   },
    { icon: Settings, label: "Modules Active", value: "8",     color: "text-cyan-400",   bg: "bg-cyan-500/20"   },
    { icon: Calendar, label: "Member Since",   value: "2024",  color: "text-amber-400",  bg: "bg-amber-500/20"  },
  ];

  return (
    <div className="p-8">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="max-w-4xl mx-auto">
        <h1 className="text-slate-100 mb-8">Admin Profile</h1>

        {/* ── Profile Header ── */}
        <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }}
          className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-xl p-8 mb-6">
          <div className="flex items-start gap-6 flex-wrap">
            <AvatarUpload avatar={formData.avatar} name={formData.name} onAvatarChange={handleAvatarChange} />

            <div className="flex-1 min-w-0">
              {isEditing ? (
                <div className="space-y-3">
                  <div>
                    <label className="text-slate-400 text-xs mb-1 block">Display Name</label>
                    <input value={formData.name} onChange={(e) => set("name", e.target.value)}
                      className="w-full bg-slate-900/50 border border-slate-600/50 rounded-lg px-4 py-2.5 text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
                  </div>
                  <div>
                    <label className="text-slate-400 text-xs mb-1 block">Bio</label>
                    <textarea value={formData.bio} onChange={(e) => set("bio", e.target.value)} rows={3}
                      className="w-full bg-slate-900/50 border border-slate-600/50 rounded-lg px-4 py-2.5 text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all resize-none" />
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-center gap-3 mb-1 flex-wrap">
                    <h2 className="text-slate-100">{formData.name}</h2>
                    <span className="px-2.5 py-0.5 rounded-full text-xs bg-purple-500/20 text-purple-400 border border-purple-500/30 flex items-center gap-1">
                      <Shield className="w-3 h-3" /> Administrator
                    </span>
                  </div>
                  <p className="text-slate-400 text-sm mb-3">{formData.bio}</p>
                  <div className="flex items-center gap-2 text-slate-500 text-sm mb-4">
                    <Mail className="w-4 h-4" />
                    <span>{formData.email || "admin@neuralearn.edu"}</span>
                  </div>
                </>
              )}

              <div className="flex flex-wrap gap-3">
                {isEditing ? (
                  <>
                    <motion.button
                      whileHover={!saving ? { scale: 1.02, boxShadow: "0 6px 20px rgba(168,85,247,0.25)" } : {}}
                      whileTap={!saving ? { scale: 0.97 } : {}}
                      onClick={handleSave} disabled={saving}
                      className="px-6 py-2.5 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg flex items-center gap-2 shadow-md transition-all disabled:opacity-60 disabled:cursor-not-allowed">
                      <Save className="w-4 h-4" /> {saving ? "Saving…" : "Save Changes"}
                    </motion.button>
                    <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} onClick={handleCancel}
                      className="px-6 py-2.5 bg-slate-700/50 text-slate-300 rounded-lg hover:bg-slate-700 transition-colors">
                      Cancel
                    </motion.button>
                  </>
                ) : (
                  <>
                    <motion.button
                      whileHover={{ scale: 1.02, boxShadow: "0 6px 20px rgba(168,85,247,0.25)" }}
                      whileTap={{ scale: 0.97 }} onClick={() => setIsEditing(true)}
                      className="px-6 py-2.5 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg flex items-center gap-2 shadow-md transition-all">
                      <Edit3 className="w-4 h-4" /> Edit Profile
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.02, boxShadow: "0 4px 16px rgba(100,116,139,0.2)" }}
                      whileTap={{ scale: 0.97 }} onClick={() => setShowPasswordModal(true)}
                      className="px-6 py-2.5 bg-slate-700/50 text-slate-300 rounded-lg hover:bg-slate-700 flex items-center gap-2 transition-all">
                      <Key className="w-4 h-4" /> Change Password
                    </motion.button>
                  </>
                )}
              </div>
            </div>
          </div>
        </motion.div>

        {/* ── Stats ── */}
        <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.08 }}
          className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          {adminStats.map((s, i) => (
            <motion.div key={i} whileHover={{ y: -3, boxShadow: "0 8px 24px rgba(0,0,0,0.15)" }}
              className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-xl p-5 transition-all">
              <div className={`w-10 h-10 rounded-lg ${s.bg} flex items-center justify-center mb-3`}>
                <s.icon className={`w-5 h-5 ${s.color}`} />
              </div>
              <div className={`text-2xl ${s.color} mb-0.5`}>{s.value}</div>
              <div className="text-slate-500 text-xs">{s.label}</div>
            </motion.div>
          ))}
        </motion.div>

        {/* ── Account Information ── */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.12 }}
          className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-xl p-8 mb-6">
          <h2 className="text-slate-100 mb-6">Account Information</h2>

          {isEditing ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              <div>
                <label className="text-slate-400 text-sm mb-1.5 block">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input type="email" value={formData.email} onChange={(e) => set("email", e.target.value)}
                    className="w-full bg-slate-900/50 border border-slate-600/50 rounded-lg pl-10 pr-4 py-2.5 text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
                </div>
              </div>
              <div>
                <label className="text-slate-400 text-sm mb-1.5 block">Department</label>
                <input value={formData.department} onChange={(e) => set("department", e.target.value)}
                  className="w-full bg-slate-900/50 border border-slate-600/50 rounded-lg px-4 py-2.5 text-slate-100 focus:outline-none focus:ring-2 focus:ring-purple-500/50 transition-all" />
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {[
                { icon: User,     color: "text-purple-400", label: "Full Name",     value: formData.name        },
                { icon: Mail,     color: "text-cyan-400",   label: "Email Address", value: formData.email || "admin@neuralearn.edu" },
                { icon: Shield,   color: "text-pink-400",   label: "Role",          value: "Administrator"      },
                { icon: Settings, color: "text-amber-400",  label: "Department",    value: formData.department  },
              ].map(({ icon: Icon, color, label, value }) => (
                <div key={label} className="flex items-center gap-3">
                  <Icon className={`w-5 h-5 ${color} flex-shrink-0`} />
                  <div>
                    <p className="text-slate-500 text-sm">{label}</p>
                    <p className="text-slate-200">{value}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* ── Security ── */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.18 }}
          className="bg-slate-800/50 backdrop-blur-xl border border-slate-700/50 rounded-xl p-8">
          <h2 className="text-slate-100 mb-6 flex items-center gap-2">
            <Lock className="w-5 h-5 text-purple-400" /> Security
          </h2>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-4 bg-slate-900/40 rounded-xl border border-slate-700/40">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-slate-700/60 flex items-center justify-center">
                  <Key className="w-5 h-5 text-slate-400" />
                </div>
                <div>
                  <p className="text-slate-200 text-sm font-medium">Password</p>
                  <p className="text-slate-500 text-xs">Last changed: recently</p>
                </div>
              </div>
              <motion.button
                whileHover={{ scale: 1.03, boxShadow: "0 4px 16px rgba(168,85,247,0.25)" }}
                whileTap={{ scale: 0.97 }} onClick={() => setShowPasswordModal(true)}
                className="px-5 py-2 bg-purple-500/20 text-purple-400 border border-purple-500/30 rounded-lg hover:bg-purple-500/30 transition-all text-sm flex items-center gap-2">
                <Shield className="w-4 h-4" /> Change Password
              </motion.button>
            </div>

            <div className="flex items-center justify-between p-4 bg-slate-900/40 rounded-xl border border-slate-700/40">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-green-500/15 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5 text-green-400" />
                </div>
                <div>
                  <p className="text-slate-200 text-sm font-medium">Two-Factor Authentication</p>
                  <p className="text-slate-500 text-xs">Enabled via email verification</p>
                </div>
              </div>
              <span className="px-3 py-1 rounded-full text-xs bg-green-500/20 text-green-400">Active</span>
            </div>
          </div>
        </motion.div>
      </motion.div>

      <AnimatePresence>
        {showPasswordModal && (
          <PasswordModal key="pw-modal" onClose={() => setShowPasswordModal(false)} />
        )}
      </AnimatePresence>
    </div>
  );
}