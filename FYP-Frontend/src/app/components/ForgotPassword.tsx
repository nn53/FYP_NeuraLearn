// src/app/components/ForgotPassword.tsx
// ─────────────────────────────────────────────────────────────────────────────
// Store contract (authStore.ts):
//   isSendingReset  : boolean
//   resetEmailSent  : boolean
//   resetError      : string | null
//   forgotPassword  : (email: string) => Promise<boolean>
//   clearResetState : () => void
//   clearResetError : () => void
// ─────────────────────────────────────────────────────────────────────────────

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Brain, Mail, ArrowLeft, AlertCircle, CheckCircle2, Send } from 'lucide-react';
import { toast } from 'sonner';
import { useAuthStore } from '../../store/authStore';

interface ForgotPasswordProps {
  onNavigate: (page: string) => void;
}

export default function ForgotPassword({ onNavigate }: ForgotPasswordProps) {
  // ── Exact store fields ─────────────────────────────────────
  const {
    isSendingReset: loading,      // true while POST /auth/forgot-password/ is in-flight
    resetEmailSent: submitted,    // true after a successful (or silently-swallowed) response
    resetError,                   // string | null — real server error (5xx etc.)
    forgotPassword,               // (email) => Promise<boolean>
    clearResetState,              // resets all reset-related flags
    clearResetError,              // clears resetError only
  } = useAuthStore();

  const [email, setEmail] = useState('');
  const [error, setError] = useState('');

  // Wipe store state when user navigates away so the form resets cleanly
  useEffect(() => () => clearResetState(), []);

  // Show store-level API errors inline + as a toast
  useEffect(() => {
    if (resetError) {
      setError(resetError);
      toast.error(resetError);
      clearResetError();
    }
  }, [resetError]);

  function validate(): boolean {
    if (!email.trim())               { setError('Email is required.');                    return false; }
    if (!/\S+@\S+\.\S+/.test(email)) { setError('Please enter a valid email address.');   return false; }
    return true;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    setError('');
    // forgotPassword → true means email was sent (or silently swallowed for security)
    //                 → false means a real server error occurred (already put in resetError)
    const ok = await forgotPassword(email.trim().toLowerCase());
    if (ok) toast.success('Reset link sent — check your inbox!');
  }

  // Resend: clear previous success state then re-call the same action
  async function handleResend() {
    clearResetState();
    setError('');
    const ok = await forgotPassword(email.trim().toLowerCase());
    if (ok) toast.success('Reset link re-sent!');
  }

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
            Forgot Password?
          </motion.h1>
          <motion.p
            initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.3 }}
            className="text-slate-600 dark:text-slate-400"
          >
            No worries — we'll send you a reset link
          </motion.p>
        </div>

        {/* Card */}
        <motion.div
          initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.4 }}
          className="bg-white dark:bg-slate-800/50 backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-2xl p-8 shadow-[0_8px_30px_rgba(0,0,0,0.06)] dark:shadow-2xl"
        >
          <AnimatePresence mode="wait">

            {/* ── Email form (submitted=false) ── */}
            {!submitted && (
              <motion.div
                key="form"
                initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: -10 }}
              >
                <p className="text-slate-500 dark:text-slate-400 text-sm mb-6 leading-relaxed">
                  Enter the email address linked to your NeuraLearn account.
                  We'll send a secure link to reset your password.
                </p>

                <form onSubmit={handleSubmit} className="space-y-5" noValidate>
                  <div>
                    <label className="block text-slate-700 dark:text-slate-300 mb-2 font-medium text-sm">
                      Email address <span className="text-red-400 text-xs">*</span>
                    </label>
                    <div className="relative">
                      <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400 dark:text-slate-500" />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => { setEmail(e.target.value); if (error) setError(''); }}
                        className={`w-full bg-slate-50 dark:bg-slate-900/50 border ${
                          error
                            ? 'border-red-500 focus:ring-red-500/30'
                            : 'border-slate-200 dark:border-slate-600/50 focus:ring-cyan-500/50 focus:border-cyan-500/50'
                        } rounded-xl pl-12 pr-4 py-3 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 transition-all`}
                        placeholder="you@example.com"
                        autoFocus
                        disabled={loading}
                      />
                    </div>

                    <AnimatePresence>
                      {error && (
                        <motion.p
                          initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                          className="text-red-400 text-sm mt-1.5 flex items-center gap-1"
                        >
                          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" /> {error}
                        </motion.p>
                      )}
                    </AnimatePresence>
                  </div>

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
                        Sending…
                      </>
                    ) : (
                      <><Send className="w-4 h-4" /> Send Reset Link</>
                    )}
                  </motion.button>
                </form>

                <p className="mt-6 text-center text-sm text-slate-500 dark:text-slate-400">
                  Remember your password?{' '}
                  <button
                    onClick={() => onNavigate('login')}
                    className="text-cyan-600 dark:text-cyan-400 font-medium hover:underline transition-colors"
                  >
                    Sign in
                  </button>
                </p>
              </motion.div>
            )}

            {/* ── Success state (submitted=true) ── */}
            {submitted && (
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
                  Reset link sent!
                </h2>
                <p className="text-slate-500 dark:text-slate-400 text-sm leading-relaxed mb-2">
                  We've sent a password reset link to
                </p>
                <p className="text-cyan-600 dark:text-cyan-400 font-medium text-sm mb-6 break-all">
                  {email}
                </p>
                <p className="text-slate-400 dark:text-slate-500 text-xs mb-8">
                  Didn't receive it? Check your spam folder or wait a few minutes.
                </p>

                <div className="space-y-3">
                  <motion.button
                    whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                    onClick={handleResend}
                    disabled={loading}
                    className="w-full border border-slate-200 dark:border-slate-600/50 text-slate-600 dark:text-slate-300 font-medium py-3 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-all text-sm disabled:opacity-60 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {loading ? (
                      <>
                        <motion.span
                          animate={{ rotate: 360 }}
                          transition={{ duration: 0.9, repeat: Infinity, ease: 'linear' }}
                          className="w-3.5 h-3.5 border-2 border-slate-400/40 border-t-slate-400 rounded-full inline-block"
                        />
                        Sending…
                      </>
                    ) : 'Resend link'}
                  </motion.button>

                  <motion.button
                    whileHover={{ scale: 1.02, boxShadow: '0 8px 24px rgba(6,182,212,0.35)' }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => onNavigate('login')}
                    className="w-full bg-gradient-to-r from-cyan-500 to-purple-500 text-white font-medium py-3 rounded-xl shadow-lg shadow-cyan-500/25 transition-all text-sm"
                  >
                    Back to Sign In
                  </motion.button>
                </div>
              </motion.div>
            )}

          </AnimatePresence>
        </motion.div>
      </motion.div>
    </div>
  );
}