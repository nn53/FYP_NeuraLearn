// src/app/components/ResetPassword.tsx
// ─────────────────────────────────────────────────────────────────────────────
// Store contract (authStore.ts):
//   isResettingPassword : boolean
//   resetSuccess        : boolean
//   tokenValid          : boolean | null   (null = not checked yet)
//   resetError          : string | null
//   verifyResetToken    : (uid, token) => Promise<boolean>
//   resetPassword       : (uid, token, newPassword, confirmPassword) => Promise<boolean>
//   clearResetState     : () => void
//   clearResetError     : () => void
//
// Backend contract (views.py):
//   GET  /api/auth/reset-password/verify/?uid=…&token=…
//        → 200 { valid: true, role: "student"|"admin" }
//        → 400 { valid: false, detail: "…" }
//
//   POST /api/auth/reset-password/
//        body: { uid, token, new_password, confirm_password }
//        → 200 { detail: "…", role: "student"|"admin" }
//        → 400 { … }
//
// URL params expected: ?uid=…&token=…
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Brain, Lock, ArrowLeft, AlertCircle, CheckCircle2,
  Eye, EyeOff, ShieldCheck, Loader2, XCircle,
} from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '../../store/authStore';

interface ResetPasswordProps {
  onNavigate: (page: string) => void;
}

// ── Password strength helper ──────────────────────────────────
function getStrength(p: string): { level: number; label: string; color: string } {
  if (!p) return { level: 0, label: '', color: '' };
  let score = 0;
  if (p.length >= 8)          score++;
  if (/[A-Z]/.test(p))        score++;
  if (/[0-9]/.test(p))        score++;
  if (/[^A-Za-z0-9]/.test(p)) score++;
  if (score <= 1) return { level: 1, label: 'Weak',   color: 'bg-red-500'    };
  if (score === 2) return { level: 2, label: 'Fair',   color: 'bg-amber-500'  };
  if (score === 3) return { level: 3, label: 'Good',   color: 'bg-cyan-500'   };
  return               { level: 4, label: 'Strong', color: 'bg-emerald-500' };
}

export default function ResetPassword({ onNavigate }: ResetPasswordProps) {
  // ── Exact store fields ─────────────────────────────────────
  const {
    isResettingPassword: loading,   // true while POST /auth/reset-password/ in-flight
    resetSuccess:        success,   // true after successful password reset
    tokenValid,                     // null | true | false
    resetError,                     // string | null
    verifyResetToken,               // (uid, token) => Promise<boolean>
    resetPassword,                  // (uid, token, newPw, confirmPw) => Promise<boolean>
    clearResetState,
    clearResetError,
  } = useAuthStore();

  // ── URL params ─────────────────────────────────────────────
  const [uid,   setUid]   = useState('');
  const [token, setToken] = useState('');

  // ── Form state ─────────────────────────────────────────────
  const [password,     setPassword]     = useState('');
  const [confirm,      setConfirm]      = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm,  setShowConfirm]  = useState(false);
  const [errors,       setErrors]       = useState<{ password?: string; confirm?: string }>({});
  const [isVerifying,  setIsVerifying]  = useState(true);   // spinner while token is checked

  // ── On mount: read URL params → verify token ───────────────
  useEffect(() => {
    const params     = new URLSearchParams(window.location.search);
    const uidParam   = params.get('uid')   ?? '';
    const tokenParam = params.get('token') ?? '';
    setUid(uidParam);
    setToken(tokenParam);

    if (!uidParam || !tokenParam) {
      // Nothing to verify — show invalid state immediately
      setIsVerifying(false);
      return;
    }

    // verifyResetToken hits GET /api/auth/reset-password/verify/
    // and sets tokenValid = true | false in the store
    verifyResetToken(uidParam, tokenParam).finally(() => setIsVerifying(false));

    return () => clearResetState();
  }, []);

  // ── Auto-redirect to login 2.5 s after success ─────────────
  useEffect(() => {
    if (success) {
      const id = setTimeout(() => onNavigate('login'), 2500);
      return () => clearTimeout(id);
    }
  }, [success]);

  // ── Surface API errors as toast + inline ───────────────────
  useEffect(() => {
    if (resetError) {
      toast.error(resetError);
      clearResetError();
    }
  }, [resetError]);

  // ── Client-side validation ─────────────────────────────────
  function validate(): boolean {
    const errs: typeof errors = {};
    if (!password)               errs.password = 'Password is required.';
    else if (password.length < 8) errs.password = 'Password must be at least 8 characters.';
    if (!confirm)                errs.confirm  = 'Please confirm your password.';
    else if (confirm !== password) errs.confirm = 'Passwords do not match.';
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  // ── Submit: calls store.resetPassword ─────────────────────
  // store sends: { uid, token, new_password, confirm_password }
  // which matches your ResetPasswordSerializer field names exactly.
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;

    const ok = await resetPassword(uid, token, password, confirm);
    if (ok) toast.success('Password reset! Redirecting…');
  }

  const str = getStrength(password);

  // ── Loading spinner (token verification in progress) ───────
  if (isVerifying) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-slate-100/50 to-slate-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950">
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center gap-4 text-slate-400">
          <Loader2 className="w-10 h-10 animate-spin text-cyan-500" />
          <p className="text-sm">Verifying reset link…</p>
        </motion.div>
      </div>
    );
  }

  // ── Invalid / missing token ─────────────────────────────────
  // tokenValid === false  →  backend returned 400
  // !uid || !token        →  URL params were missing entirely
  if (tokenValid === false || (!uid || !token)) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-slate-100/50 to-slate-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 p-4 relative overflow-hidden">
        <div className="absolute inset-0 overflow-hidden pointer-events-none">
          <motion.div
            animate={{ scale: [1, 1.2], rotate: [0, 90] }}
            transition={{ duration: 10, repeat: Infinity, ease: 'linear', repeatType: 'reverse' }}
            className="absolute top-1/4 -right-40 w-96 h-96 bg-red-500/10 dark:bg-red-500/5 rounded-full blur-3xl"
          />
        </div>

        <motion.div
          initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
          className="w-full max-w-md relative z-10"
        >
          <div className="bg-white dark:bg-slate-800/50 backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-2xl p-8 shadow-[0_8px_30px_rgba(0,0,0,0.06)] dark:shadow-2xl text-center">
            <motion.div
              initial={{ scale: 0 }} animate={{ scale: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.1 }}
              className="w-16 h-16 rounded-full bg-red-500/10 border border-red-500/30 flex items-center justify-center mx-auto mb-5"
            >
              <XCircle className="w-8 h-8 text-red-500" />
            </motion.div>

            <h2 className="text-slate-900 dark:text-slate-100 text-xl font-semibold mb-2">
              Link expired
            </h2>
            <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed mb-6">
              This password reset link is invalid or has expired.
              Reset links are only valid for{' '}
              <span className="font-medium text-slate-700 dark:text-slate-200">1 hour</span>.
            </p>

            <div className="space-y-3">
              <motion.button
                whileHover={{ scale: 1.02, boxShadow: '0 8px 24px rgba(6,182,212,0.35)' }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onNavigate('forgot-password')}
                className="w-full bg-gradient-to-r from-cyan-500 to-purple-500 text-white font-medium py-3.5 rounded-xl shadow-lg transition-all"
              >
                Request new link
              </motion.button>
              <button
                onClick={() => onNavigate('login')}
                className="w-full text-slate-500 dark:text-slate-400 text-sm py-2 hover:text-slate-700 dark:hover:text-slate-200 transition-colors"
              >
                Back to Sign In
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  // ── Main reset form (tokenValid === true) ───────────────────
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-50 via-slate-100/50 to-slate-50 dark:from-slate-950 dark:via-slate-900 dark:to-slate-950 p-4 relative overflow-hidden">

      {/* Back button */}
      <motion.button
        initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.5 }}
        onClick={() => onNavigate('login')}
        className="absolute top-6 left-6 flex items-center gap-2 text-slate-600 dark:text-slate-400 hover:text-cyan-600 dark:hover:text-cyan-400 transition-colors group z-20"
      >
        <ArrowLeft className="w-5 h-5 transition-transform group-hover:-translate-x-1" />
        <span className="font-medium text-sm relative after:absolute after:bottom-0 after:left-0 after:w-0 after:h-[1.5px] after:bg-cyan-500 after:transition-all after:duration-300 group-hover:after:w-full">
          Back to Sign In
        </span>
      </motion.button>

      {/* Background blobs */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <motion.div
          animate={{ scale: [1, 1.2], rotate: [0, 90] }}
          transition={{ duration: 10, repeat: Infinity, ease: 'linear', repeatType: 'reverse' }}
          className="absolute top-1/4 -right-40 w-96 h-96 bg-cyan-500/20 dark:bg-cyan-500/10 rounded-full blur-3xl"
        />
        <motion.div
          animate={{ scale: [1, 1.3], rotate: [0, -90] }}
          transition={{ duration: 12.5, repeat: Infinity, ease: 'linear', repeatType: 'reverse' }}
          className="absolute bottom-1/4 -left-40 w-96 h-96 bg-purple-500/20 dark:bg-purple-500/10 rounded-full blur-3xl"
        />
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.5 }}
        className="w-full max-w-md relative z-10"
      >
        {/* Logo + heading */}
        <div className="text-center mb-8">
          <motion.div
            initial={{ rotate: -180, opacity: 0 }} animate={{ rotate: 0, opacity: 1 }}
            transition={{ duration: 0.8, ease: 'easeOut' }}
            className="inline-block mb-6"
          >
            <div className="relative">
              <div className="absolute inset-0 bg-gradient-to-r from-cyan-500 to-purple-500 rounded-2xl blur-xl opacity-40" />
              <div className="relative bg-gradient-to-br from-cyan-500 to-purple-500 rounded-2xl p-4">
                <Brain className="w-12 h-12 text-white" />
              </div>
            </div>
          </motion.div>

          <motion.h1
            initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.2 }}
            className="text-3xl font-semibold text-slate-900 dark:text-slate-100 mb-2"
          >
            Reset Password
          </motion.h1>
          <motion.p
            initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }}
            className="text-slate-600 dark:text-slate-400"
          >
            Choose a new secure password for your account
          </motion.p>
        </div>

        {/* Card */}
        <motion.div
          initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.4 }}
          className="bg-white dark:bg-slate-800/50 backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-2xl p-8 shadow-[0_8px_30px_rgba(0,0,0,0.06)] dark:shadow-2xl"
        >
          <AnimatePresence mode="wait">

            {/* ── Password form (success=false) ── */}
            {!success && (
              <motion.div
                key="form"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: -10 }}
              >
                <form onSubmit={handleSubmit} className="space-y-5" noValidate>

                  {/* New Password */}
                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 mb-2 font-medium text-sm">
                      New Password <span className="text-red-400 text-xs">*</span>
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 dark:text-slate-500" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (errors.password) setErrors((p) => ({ ...p, password: '' }));
                        }}
                        className={`w-full bg-slate-50 dark:bg-slate-900/50 border ${
                          errors.password
                            ? 'border-red-500'
                            : 'border-slate-200 dark:border-slate-600/50'
                        } rounded-xl pl-12 pr-12 py-3 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/50 transition-all`}
                        placeholder="Min. 8 characters"
                        autoFocus
                        disabled={loading}
                      />
                      <motion.button
                        type="button"
                        onClick={() => setShowPassword((v) => !v)}
                        whileHover={{ scale: 1.15 }} whileTap={{ scale: 0.9 }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 hover:text-cyan-500 dark:hover:text-cyan-400 transition-colors focus:outline-none"
                      >
                        <AnimatePresence mode="wait" initial={false}>
                          <motion.span
                            key={showPassword ? 'hide' : 'show'}
                            initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.7 }}
                            transition={{ duration: 0.15 }}
                            className="inline-flex"
                          >
                            {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                          </motion.span>
                        </AnimatePresence>
                      </motion.button>
                    </div>

                    {/* Strength bar */}
                    {password && (
                      <motion.div initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} className="mt-2.5">
                        <div className="flex gap-1 mb-1">
                          {[1, 2, 3, 4].map((i) => (
                            <div
                              key={i}
                              className={`h-1 flex-1 rounded-full transition-all duration-300 ${
                                i <= str.level ? str.color : 'bg-slate-200 dark:bg-slate-700'
                              }`}
                            />
                          ))}
                        </div>
                        <p className={`text-xs ${
                          str.level === 1 ? 'text-red-500' :
                          str.level === 2 ? 'text-amber-500' :
                          str.level === 3 ? 'text-cyan-500' : 'text-emerald-500'
                        }`}>
                          {str.label} password
                        </p>
                      </motion.div>
                    )}

                    <AnimatePresence>
                      {errors.password && (
                        <motion.p
                          initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                          className="text-red-400 text-sm mt-1.5 flex items-center gap-1"
                        >
                          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" /> {errors.password}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Confirm Password */}
                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 mb-2 font-medium text-sm">
                      Confirm Password <span className="text-red-400 text-xs">*</span>
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 dark:text-slate-500" />
                      <input
                        type={showConfirm ? 'text' : 'password'}
                        value={confirm}
                        onChange={(e) => {
                          setConfirm(e.target.value);
                          if (errors.confirm) setErrors((p) => ({ ...p, confirm: '' }));
                        }}
                        className={`w-full bg-slate-50 dark:bg-slate-900/50 border ${
                          errors.confirm         ? 'border-red-500' :
                          confirm && confirm === password ? 'border-emerald-500' :
                          'border-slate-200 dark:border-slate-600/50'
                        } rounded-xl pl-12 pr-12 py-3 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 focus:border-cyan-500/50 transition-all`}
                        placeholder="Repeat password"
                        disabled={loading}
                      />
                      <motion.button
                        type="button"
                        onClick={() => setShowConfirm((v) => !v)}
                        whileHover={{ scale: 1.15 }} whileTap={{ scale: 0.9 }}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-slate-500 hover:text-cyan-500 dark:hover:text-cyan-400 transition-colors focus:outline-none"
                      >
                        <AnimatePresence mode="wait" initial={false}>
                          <motion.span
                            key={showConfirm ? 'hide' : 'show'}
                            initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.7 }}
                            transition={{ duration: 0.15 }}
                            className="inline-flex"
                          >
                            {showConfirm ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                          </motion.span>
                        </AnimatePresence>
                      </motion.button>
                    </div>

                    <AnimatePresence>
                      {errors.confirm && (
                        <motion.p
                          initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                          className="text-red-400 text-sm mt-1.5 flex items-center gap-1"
                        >
                          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" /> {errors.confirm}
                        </motion.p>
                      )}
                      {confirm && confirm === password && !errors.confirm && (
                        <motion.p
                          initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                          className="text-emerald-500 text-sm mt-1.5 flex items-center gap-1"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 flex-shrink-0" /> Passwords match
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>

                  {/* Submit */}
                  <motion.button
                    whileHover={{ scale: 1.02, boxShadow: '0 8px 24px rgba(6,182,212,0.35)' }}
                    whileTap={{ scale: 0.98 }}
                    type="submit"
                    disabled={loading}
                    className="w-full bg-gradient-to-r from-cyan-500 to-purple-500 text-white font-medium py-3.5 rounded-xl transition-all shadow-lg shadow-cyan-500/25 hover:shadow-xl hover:shadow-cyan-500/40 flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed"
                  >
                    {loading ? (
                      <>
                        <motion.span
                          animate={{ rotate: 360 }}
                          transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
                          className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full inline-block"
                        />
                        Resetting…
                      </>
                    ) : (
                      <><ShieldCheck className="w-4 h-4" /> Reset Password</>
                    )}
                  </motion.button>
                </form>

                <p className="mt-5 text-center text-xs text-slate-400 dark:text-slate-500">
                  Use at least 8 characters with uppercase letters, numbers, and symbols.
                </p>
              </motion.div>
            )}

            {/* ── Success state (success=true) ── */}
            {success && (
              <motion.div
                key="success"
                initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
                className="text-center py-4"
              >
                <motion.div
                  initial={{ scale: 0 }} animate={{ scale: 1 }}
                  transition={{ type: 'spring', stiffness: 260, damping: 18, delay: 0.1 }}
                  className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center mx-auto mb-5"
                >
                  <CheckCircle2 className="w-8 h-8 text-emerald-500" />
                </motion.div>

                <h2 className="text-slate-900 dark:text-slate-100 text-xl font-semibold mb-2">
                  Password reset successfully!
                </h2>
                <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed mb-6">
                  Your password has been updated. You'll be redirected to the sign-in page in a moment.
                </p>

                {/* Progress bar — 2.5 s matches the setTimeout above */}
                <motion.div
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 2.5, ease: 'linear' }}
                  className="h-1 bg-gradient-to-r from-cyan-500 to-purple-500 rounded-full mb-6 origin-left"
                />

                <motion.button
                  whileHover={{ scale: 1.02, boxShadow: '0 8px 24px rgba(6,182,212,0.35)' }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => onNavigate('login')}
                  className="w-full bg-gradient-to-r from-cyan-500 to-purple-500 text-white font-medium py-3.5 rounded-xl shadow-lg shadow-cyan-500/25 transition-all"
                >
                  Go to Sign In
                </motion.button>
              </motion.div>
            )}

          </AnimatePresence>
        </motion.div>
      </motion.div>
    </div>
  );
}