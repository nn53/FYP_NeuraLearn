import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ClipboardList, Timer, Award, ChevronRight, Check,
  Sparkles, FileText, Loader2, AlertCircle, History,
  BookOpen, CheckCircle2, XCircle, Clock, ChevronDown,
} from 'lucide-react';
import { toast } from 'sonner';
import { useQuizStore } from '../../store/quizStore';
import { useAuthStore } from '../../store/authStore';
import type { ApiQuiz, ApiQuestion, SubmitAnswerPayload, StudentMaterial } from '../../services/quizService';
import { logActivity } from '../hooks/useStudySession';
import ReviewModal from './ReviewModal';
import ConfirmModal from './ConfirmModal';
import CountUpAnimation, { CircularProgress } from './CountUpAnimation';

// ─── Local UI interface ───────────────────────────────────────────────────────

interface QuizCard {
  id: number;
  title: string;
  description: string;
  questions: number;
  duration: number;
  difficulty: string;
  topic: string;
  type: 'admin' | 'ai';
  source?: string;
  is_accepting_attempts: boolean;
}

function mapApiQuiz(q: ApiQuiz): QuizCard {
  return {
    id: q.id,
    title: q.title,
    description: q.description || `${q.department} · Semester ${q.semester}`,
    questions: q.total_questions,
    duration: q.time_limit_minutes,
    difficulty: q.semester <= 2 ? 'Beginner' : q.semester <= 5 ? 'Intermediate' : 'Advanced',
    topic: q.department,
    type: q.quiz_type === 'ai_generated' ? 'ai' : 'admin',
    source: q.quiz_type === 'ai_generated' ? 'AI Generated' : undefined,
    is_accepting_attempts: q.is_accepting_attempts,
  };
}

function extractOptions(q: ApiQuestion): string[] {
  return [q.option_a, q.option_b, q.option_c, q.option_d];
}

const OPTION_KEYS = ['a', 'b', 'c', 'd'] as const;

// ─── PDF Selector Modal ───────────────────────────────────────────────────────
// Step 1: pick a PDF  →  Step 2: enter topic + confirm  →  generating…

interface AIGenerateModalProps {
  onClose: () => void;
  onStarted: (quizId: number) => void;  // called after quiz + attempt ready
}

function AIGenerateModal({ onClose, onStarted }: AIGenerateModalProps) {
  const { myMaterials, myMaterialsLoading, isGenerating, generateError, fetchMyMaterials, studentGenerateQuiz } = useQuizStore();

  const [step, setStep] = useState<'select' | 'confirm'>('select');
  const [selectedMaterial, setSelectedMaterial] = useState<StudentMaterial | null>(null);
  const [topic, setTopic] = useState('');
  const [numQ, setNumQ] = useState(10);
  const [localError, setLocalError] = useState('');

  useEffect(() => {
    fetchMyMaterials();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelectMaterial = (m: StudentMaterial) => {
    if (!m.is_indexed) {
      toast.warning('This PDF is not indexed yet. Try again later.');
      return;
    }
    setSelectedMaterial(m);
    setStep('confirm');
    setLocalError('');
  };

  const handleGenerate = async () => {
    if (!selectedMaterial) return;
    if (!topic.trim()) { setLocalError('Please enter a topic.'); return; }
    setLocalError('');

    try {
      const result = await studentGenerateQuiz({
        material_id: selectedMaterial.id,
        topic: topic.trim(),
        num_questions: numQ,
      });
      toast.success(`Quiz ready: ${result.quiz.title}`);
      onStarted(result.quiz.id);
      onClose();
    } catch (err: any) {
      setLocalError(err?.response?.data?.detail || generateError || 'Generation failed. Try again.');
    }
  };

  const errorMsg = localError || generateError || '';

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94 }}
        transition={{ type: 'spring', stiffness: 320, damping: 28 }}
        onClick={e => e.stopPropagation()}
        className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden"
      >
        {/* Gradient bar */}
        <div className="h-1.5 bg-gradient-to-r from-purple-500 to-pink-500" />

        <div className="p-6">
          {/* Header */}
          <div className="flex items-center gap-3 mb-5">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center flex-shrink-0">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                {step === 'select' ? 'Select a PDF' : 'Configure Quiz'}
              </h2>
              <p className="text-xs text-slate-400">
                {step === 'select'
                  ? 'Pick one of your uploaded & indexed PDFs'
                  : `From: ${selectedMaterial?.original_filename || selectedMaterial?.title}`}
              </p>
            </div>
            {step === 'confirm' && (
              <button
                onClick={() => setStep('select')}
                className="ml-auto text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 underline"
              >
                ← Change PDF
              </button>
            )}
          </div>

          {/* Error */}
          {errorMsg && (
            <div className="mb-4 flex items-center gap-2 px-3 py-2.5 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-xl text-sm text-red-600 dark:text-red-400">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {errorMsg}
            </div>
          )}

          {/* ── STEP 1: PDF selector ── */}
          {step === 'select' && (
            <>
              {myMaterialsLoading ? (
                <div className="flex justify-center py-10">
                  <Loader2 className="w-6 h-6 animate-spin text-purple-400" />
                </div>
              ) : myMaterials.length === 0 ? (
                <div className="text-center py-10 text-slate-400">
                  <FileText className="w-10 h-10 mx-auto mb-2 opacity-40" />
                  <p className="text-sm">No uploaded PDFs found.</p>
                  <p className="text-xs mt-1">Upload a PDF in the Materials section first.</p>
                </div>
              ) : (
                <div className="space-y-2 max-h-64 overflow-y-auto pr-1">
                  {myMaterials.map(m => (
                    <motion.button
                      key={m.id}
                      whileHover={{ scale: 1.01 }}
                      whileTap={{ scale: 0.99 }}
                      onClick={() => handleSelectMaterial(m)}
                      className={`w-full text-left flex items-center gap-3 px-4 py-3 rounded-xl border-2 transition-all ${
                        m.is_indexed
                          ? 'border-slate-200 dark:border-slate-700 hover:border-purple-400/60 hover:bg-purple-50 dark:hover:bg-purple-900/10 cursor-pointer'
                          : 'border-slate-100 dark:border-slate-800 opacity-50 cursor-not-allowed'
                      }`}
                    >
                      <div className={`w-9 h-9 rounded-lg flex items-center justify-center flex-shrink-0 ${
                        m.is_indexed
                          ? 'bg-purple-100 dark:bg-purple-900/30'
                          : 'bg-slate-100 dark:bg-slate-800'
                      }`}>
                        <FileText className={`w-4 h-4 ${m.is_indexed ? 'text-purple-500' : 'text-slate-400'}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">
                          {m.original_filename || m.title}
                        </p>
                        <p className="text-xs text-slate-400">{m.subject}</p>
                      </div>
                      {m.is_indexed ? (
                        <span className="text-xs text-green-500 flex-shrink-0">Indexed ✓</span>
                      ) : (
                        <span className="text-xs text-slate-400 flex-shrink-0">Not ready</span>
                      )}
                    </motion.button>
                  ))}
                </div>
              )}

              <div className="flex justify-end mt-5">
                <button
                  onClick={onClose}
                  className="px-5 py-2.5 text-sm text-slate-500 hover:text-slate-700 dark:hover:text-slate-300 transition-colors"
                >
                  Cancel
                </button>
              </div>
            </>
          )}

          {/* ── STEP 2: Topic + settings ── */}
          {step === 'confirm' && (
            <div className="space-y-4">
              {/* Topic input */}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Topic / Focus Area
                </label>
                <input
                  autoFocus
                  value={topic}
                  onChange={e => setTopic(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && !isGenerating && handleGenerate()}
                  placeholder="e.g. Recursion, Thermodynamics, World War II…"
                  className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-600/50 rounded-xl px-4 py-3 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-purple-500/50"
                />
                <p className="text-xs text-slate-400 mt-1">
                  The AI will pull relevant sections from your PDF and generate questions on this topic.
                </p>
              </div>

              {/* Number of questions */}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Number of Questions
                </label>
                <div className="flex gap-2">
                  {[5, 10, 15, 20].map(n => (
                    <button
                      key={n}
                      onClick={() => setNumQ(n)}
                      className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                        numQ === n
                          ? 'bg-purple-500 text-white'
                          : 'bg-slate-100 dark:bg-slate-900/50 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>

              {/* Summary pill */}
              <div className="flex items-center gap-2 bg-purple-50 dark:bg-purple-900/20 border border-purple-200 dark:border-purple-800/50 rounded-xl px-4 py-3">
                <Sparkles className="w-4 h-4 text-purple-500 flex-shrink-0" />
                <p className="text-xs text-purple-700 dark:text-purple-300">
                  <strong>{numQ} MCQ questions</strong> from your PDF, focused on "{topic || '…'}"
                </p>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-1">
                <button
                  onClick={onClose}
                  className="flex-1 py-2.5 bg-slate-100 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300 rounded-xl text-sm hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                >
                  Cancel
                </button>
                <motion.button
                  whileHover={{ scale: 1.02, boxShadow: '0 8px 24px rgba(168,85,247,0.28)' }}
                  whileTap={{ scale: 0.97 }}
                  onClick={handleGenerate}
                  disabled={isGenerating || !topic.trim()}
                  className="flex-1 py-2.5 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl text-sm font-medium disabled:opacity-60 flex items-center justify-center gap-2 transition-all"
                >
                  {isGenerating
                    ? <><Loader2 className="w-4 h-4 animate-spin" /> Generating…</>
                    : <><Sparkles className="w-4 h-4" /> Generate &amp; Start</>
                  }
                </motion.button>
              </div>
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── History Panel ────────────────────────────────────────────────────────────

function HistoryPanel() {
  const { studentHistory, studentHistoryLoading, fetchStudentHistory } = useQuizStore();
  const [expanded, setExpanded] = useState<number | null>(null);

  useEffect(() => {
    fetchStudentHistory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (studentHistoryLoading) {
    return (
      <div className="flex justify-center py-8">
        <Loader2 className="w-6 h-6 animate-spin text-purple-400" />
      </div>
    );
  }

  if (studentHistory.length === 0) {
    return (
      <div className="text-center py-10 text-slate-400">
        <History className="w-10 h-10 mx-auto mb-2 opacity-40" />
        <p className="text-sm">No AI quizzes generated yet.</p>
        <p className="text-xs mt-1">Generate one from your uploaded PDFs!</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {studentHistory.map(item => {
        const att = item.attempt;
        const pct = att?.percentage ?? null;
        const scoreColor =
          pct === null ? 'text-slate-400'
          : pct >= 80 ? 'text-green-400'
          : pct >= 60 ? 'text-amber-400'
          : 'text-red-400';
        const isOpen = expanded === item.id;

        return (
          <motion.div
            key={item.id}
            layout
            className="bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 rounded-xl overflow-hidden"
          >
            {/* Row header */}
            <button
              onClick={() => setExpanded(isOpen ? null : item.id)}
              className="w-full flex items-center gap-4 px-5 py-4 text-left hover:bg-slate-50 dark:hover:bg-slate-700/20 transition-colors"
            >
              <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-purple-100 to-pink-100 dark:from-purple-900/30 dark:to-pink-900/30 flex items-center justify-center flex-shrink-0">
                <Sparkles className="w-4 h-4 text-purple-500" />
              </div>

              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-800 dark:text-slate-200 truncate">{item.title}</p>
                <p className="text-xs text-slate-400 mt-0.5">
                  {item.source_topic} · {item.total_questions}Q · {item.duration_minutes}min
                </p>
              </div>

              <div className="flex items-center gap-3 flex-shrink-0">
                {/* Score badge */}
                {att ? (
                  att.status === 'in_progress' ? (
                    <span className="flex items-center gap-1 text-xs text-amber-500">
                      <Clock className="w-3.5 h-3.5" /> In Progress
                    </span>
                  ) : (
                    <span className={`text-sm font-semibold ${scoreColor}`}>
                      {att.score ?? 0}/{att.total_marks ?? 0}
                      <span className="text-xs ml-1 opacity-80">({Math.round(pct ?? 0)}%)</span>
                    </span>
                  )
                ) : (
                  <span className="text-xs text-slate-400">Not attempted</span>
                )}

                <motion.div
                  animate={{ rotate: isOpen ? 180 : 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                </motion.div>
              </div>
            </button>

            {/* Expanded detail */}
            <AnimatePresence>
              {isOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="overflow-hidden"
                >
                  <div className="px-5 pb-4 pt-1 border-t border-slate-100 dark:border-slate-700/50">
                    <div className="grid grid-cols-2 gap-3 mt-3">
                      <div className="bg-slate-50 dark:bg-slate-900/40 rounded-lg p-3">
                        <p className="text-xs text-slate-400 mb-0.5">Status</p>
                        <p className="text-sm font-medium text-slate-700 dark:text-slate-300 capitalize flex items-center gap-1.5">
                          {att?.status === 'submitted' && <CheckCircle2 className="w-3.5 h-3.5 text-green-400" />}
                          {att?.status === 'timed_out' && <XCircle className="w-3.5 h-3.5 text-red-400" />}
                          {att?.status === 'in_progress' && <Clock className="w-3.5 h-3.5 text-amber-400" />}
                          {att ? att.status.replace('_', ' ') : 'Not started'}
                        </p>
                      </div>
                      <div className="bg-slate-50 dark:bg-slate-900/40 rounded-lg p-3">
                        <p className="text-xs text-slate-400 mb-0.5">Submitted</p>
                        <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                          {att?.submitted_at ?? '—'}
                        </p>
                      </div>
                      {pct !== null && (
                        <div className="bg-slate-50 dark:bg-slate-900/40 rounded-lg p-3 col-span-2">
                          <p className="text-xs text-slate-400 mb-1">Performance</p>
                          <div className="h-2 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden">
                            <motion.div
                              initial={{ width: 0 }}
                              animate={{ width: `${pct}%` }}
                              transition={{ duration: 0.6, ease: 'easeOut' }}
                              className={`h-full rounded-full ${
                                pct >= 80 ? 'bg-green-400'
                                : pct >= 60 ? 'bg-amber-400'
                                : 'bg-red-400'
                              }`}
                            />
                          </div>
                          <p className={`text-xs mt-1 ${scoreColor}`}>{Math.round(pct)}%</p>
                        </div>
                      )}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        );
      })}
    </div>
  );
}

// ─── Main Quizzes Component ───────────────────────────────────────────────────

export default function Quizzes() {
  const { user } = useAuthStore();
  const {
    quizzes: apiQuizzes,
    quizzesLoading,
    activeSession,
    secondsRemaining,
    isSubmitting,
    submitResult,
    sessionError,
    sessionLoading,
    startQuiz,
    submitQuiz,
    tickTimer,
    clearSession,
    fetchQuizzes,
    fetchMyResults,
    fetchStudentHistory,
    myResults,
  } = useQuizStore();

  const [selectedQuiz, setSelectedQuiz]     = useState<QuizCard | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<{ [key: number]: number }>({});
  const [quizType, setQuizType]              = useState<'admin' | 'ai' | 'history'>('admin');
  const [showAIModal, setShowAIModal]        = useState(false);

  const adminQuizzes = apiQuizzes.filter(q => q.quiz_type !== 'ai_generated').map(mapApiQuiz);
  const aiQuizzes    = apiQuizzes.filter(q => q.quiz_type === 'ai_generated').map(mapApiQuiz);
  const quizzes      = quizType === 'admin' ? adminQuizzes : aiQuizzes;

  useEffect(() => {
    fetchQuizzes();
    fetchMyResults();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Countdown timer
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    if (activeSession && !submitResult) {
      timerRef.current = setInterval(() => tickTimer(), 1000);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [activeSession, submitResult, tickTimer]);

  // Auto-submit on timeout
  useEffect(() => {
    if (secondsRemaining === 0 && activeSession && !submitResult && !isSubmitting) {
      handleAutoSubmit();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [secondsRemaining]);

  // Log activity on submit
  useEffect(() => {
    if (submitResult && selectedQuiz && activeSession) {
      const timeTakenSeconds = (selectedQuiz.duration * 60) - secondsRemaining;
      logActivity({
        activity_type: 'quiz_attempt',
        content_title: selectedQuiz.title,
        duration_secs: timeTakenSeconds,
        metadata: { score: submitResult.auto_score, total: submitResult.total_marks },
      });
    }
  }, [submitResult, selectedQuiz, activeSession, secondsRemaining]);

  const handleStartQuiz = async (quiz: QuizCard) => {
    if (!quiz.is_accepting_attempts) {
      toast.error('This quiz is not currently available.');
      return;
    }
    setSelectedQuiz(quiz);
    setCurrentQuestion(0);
    setSelectedAnswers({});
    try {
      await startQuiz(quiz.id);
    } catch (err: any) {
      toast.error(err?.response?.data?.detail || 'Could not start quiz.');
      setSelectedQuiz(null);
    }
  };

  // Called after studentGenerateQuiz — activeSession already set by store
  const handleAIQuizStarted = (quizId: number) => {
    // Find the quiz card in the refreshed list or create a placeholder
    // The quiz-taking screen will render because activeSession is now set
    setCurrentQuestion(0);
    setSelectedAnswers({});
    setQuizType('ai');
    // Set a placeholder so the quiz-taking header has a title
    const found = apiQuizzes.find(q => q.id === quizId);
    if (found) setSelectedQuiz(mapApiQuiz(found));
    else setSelectedQuiz({ id: quizId, title: 'AI Quiz', description: '', questions: 0, duration: 20, difficulty: 'Medium', topic: '', type: 'ai', is_accepting_attempts: true });
    fetchQuizzes();
  };

  const handleAnswerSelect = (answerIndex: number) => {
    setSelectedAnswers(prev => ({ ...prev, [currentQuestion]: answerIndex }));
  };

  const handleNext = () => {
    const questions = activeSession?.questions ?? [];
    if (currentQuestion < questions.length - 1) {
      setCurrentQuestion(currentQuestion + 1);
    } else {
      handleSubmit();
    }
  };

  const handleSubmit = async () => {
    if (!selectedQuiz || !activeSession) return;
    const questions = activeSession.questions;
    const answers: SubmitAnswerPayload[] = Object.entries(selectedAnswers).map(([idx, optIdx]) => ({
      question_id: questions[Number(idx)].id,
      selected_option: OPTION_KEYS[optIdx],
    }));
    try {
      await submitQuiz(selectedQuiz.id, answers);
      if (timerRef.current) clearInterval(timerRef.current);
      fetchStudentHistory();
    } catch {
      toast.error('Submission failed. Please try again.');
    }
  };

  const handleAutoSubmit = async () => {
    toast.warning('Time is up! Submitting your answers…');
    await handleSubmit();
  };

  const handleBackToQuizzes = () => {
    clearSession();
    setSelectedQuiz(null);
    setSelectedAnswers({});
    setCurrentQuestion(0);
    fetchQuizzes();
    fetchMyResults();
    fetchStudentHistory();
  };

  // ── Results screen ──────────────────────────────────────────────────────────
  if (submitResult) {
    const { auto_score, total_marks } = submitResult;
    const score = Math.round((auto_score / (total_marks || 1)) * 100);
    const total = activeSession?.questions.length ?? total_marks;

    return (
      <div className="p-8 flex items-center justify-center min-h-screen">
        <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} className="max-w-2xl w-full">
          <div className="bg-white dark:bg-slate-800/50 backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-2xl p-12 text-center shadow-sm dark:shadow-none">
            <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.2, type: 'spring' }}
              className="w-32 h-32 mx-auto mb-6 bg-gradient-to-br from-cyan-500 to-purple-500 rounded-full flex items-center justify-center shadow-xl">
              <Award className="w-16 h-16 text-white" />
            </motion.div>
            <h1 className="text-slate-900 dark:text-slate-100 mb-4">Quiz Complete!</h1>
            <div className="text-6xl bg-gradient-to-r from-cyan-500 to-purple-500 bg-clip-text text-transparent mb-6">{score}%</div>
            <p className="text-slate-600 dark:text-slate-300 mb-8">
              {score >= 90 ? 'Excellent work! Outstanding performance!' :
               score >= 70 ? 'Great job! You have a solid understanding.' :
               score >= 50 ? 'Good effort! Review the material and try again.' :
               'Keep practicing! Review the topics and retry.'}
            </p>
            <div className="grid grid-cols-3 gap-4 mb-8">
              {[
                { label: 'Score', val: `${auto_score}/${total_marks}`, color: 'text-cyan-500' },
                { label: 'Percentage', val: `${score}%`, color: score >= 70 ? 'text-green-500' : score >= 50 ? 'text-amber-500' : 'text-red-500' },
                { label: 'Questions', val: total, color: 'text-slate-700 dark:text-slate-200' },
              ].map(s => (
                <div key={s.label} className="bg-slate-50 dark:bg-slate-900/50 rounded-xl p-4">
                  <div className="text-slate-500 dark:text-slate-400 text-sm mb-1">{s.label}</div>
                  <div className={`text-2xl font-semibold ${s.color}`}>{s.val}</div>
                </div>
              ))}
            </div>
            <p className="text-slate-400 text-sm mb-6">ℹ️ Your instructor may review and adjust your final marks.</p>
            <div className="flex gap-4 justify-center">
              <motion.button whileHover={{ scale: 1.02, boxShadow: '0 8px 24px rgba(6,182,212,0.25)' }} whileTap={{ scale: 0.98 }}
                onClick={handleBackToQuizzes}
                className="px-8 py-3 bg-gradient-to-r from-cyan-500 to-purple-500 text-white rounded-xl shadow-md font-medium">
                Back to Quizzes
              </motion.button>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  // ── Quiz-taking screen ──────────────────────────────────────────────────────
  if (selectedQuiz && activeSession) {
    const questions = activeSession.questions;
    const question  = questions[currentQuestion];
    const options   = extractOptions(question);
    const progress  = ((currentQuestion + 1) / questions.length) * 100;
    const mins = Math.floor(secondsRemaining / 60);
    const secs = secondsRemaining % 60;
    const timerColor = secondsRemaining < 60 ? 'text-red-500' : 'text-slate-700 dark:text-slate-300';

    return (
      <div className="p-8">
        <div className="max-w-4xl mx-auto">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            className="bg-white dark:bg-slate-800/50 backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-2xl p-6 mb-6 shadow-sm dark:shadow-none">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-slate-900 dark:text-slate-100">{selectedQuiz.title}</h2>
              <div className={`flex items-center gap-2 bg-slate-50 dark:bg-slate-900/50 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700/50 ${timerColor}`}>
                <Timer className={`w-5 h-5 ${secondsRemaining < 60 ? 'text-red-500' : 'text-cyan-500'}`} />
                <span className="font-medium font-mono">{mins}:{secs.toString().padStart(2, '0')}</span>
              </div>
            </div>
            <div className="flex justify-between text-slate-500 dark:text-slate-400 text-sm mb-2">
              <span>Question {currentQuestion + 1} of {questions.length}</span>
              <span>{Math.round(progress)}% Complete</span>
            </div>
            <div className="h-2 bg-slate-200 dark:bg-slate-900/50 rounded-full overflow-hidden">
              <motion.div initial={{ width: 0 }} animate={{ width: `${progress}%` }}
                className="h-full bg-gradient-to-r from-cyan-500 to-purple-500" />
            </div>
          </motion.div>

          <AnimatePresence mode="wait">
            <motion.div key={currentQuestion} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}
              className="bg-white dark:bg-slate-800/50 backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-2xl p-8 mb-6 shadow-sm dark:shadow-none">
              <h3 className="text-slate-900 dark:text-slate-100 mb-8">{question.question_text}</h3>
              <div className="space-y-3">
                {options.map((option, index) => (
                  <motion.button key={index} whileHover={{ scale: 1.01 }} whileTap={{ scale: 0.99 }}
                    onClick={() => handleAnswerSelect(index)}
                    className={`w-full text-left p-5 rounded-xl border-2 transition-all ${
                      selectedAnswers[currentQuestion] === index
                        ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-500/10 shadow-sm'
                        : 'border-slate-200 dark:border-slate-700/50 bg-slate-50 dark:bg-slate-900/30 hover:border-cyan-400/60 dark:hover:border-slate-600/50 hover:bg-white dark:hover:bg-slate-800/50'
                    }`}>
                    <div className="flex items-center gap-4">
                      <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center flex-shrink-0 ${
                        selectedAnswers[currentQuestion] === index ? 'border-cyan-500 bg-cyan-500' : 'border-slate-300 dark:border-slate-600'
                      }`}>
                        {selectedAnswers[currentQuestion] === index && <Check className="w-4 h-4 text-white" />}
                      </div>
                      <span className="text-slate-800 dark:text-slate-200">{option}</span>
                    </div>
                  </motion.button>
                ))}
              </div>
            </motion.div>
          </AnimatePresence>

          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex justify-between">
            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={handleBackToQuizzes}
              className="px-6 py-3 bg-slate-100 dark:bg-slate-700/50 text-slate-700 dark:text-slate-300 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors font-medium">
              Exit Quiz
            </motion.button>
            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} onClick={handleNext}
              disabled={selectedAnswers[currentQuestion] === undefined || isSubmitting}
              className="flex items-center gap-2 px-8 py-3 bg-gradient-to-r from-cyan-500 to-purple-500 text-white rounded-xl shadow-md font-medium disabled:opacity-50 disabled:cursor-not-allowed">
              {isSubmitting
                ? <><Loader2 className="w-5 h-5 animate-spin" /> Submitting…</>
                : <><span>{currentQuestion === questions.length - 1 ? 'Finish' : 'Next'}</span><ChevronRight className="w-5 h-5" /></>
              }
            </motion.button>
          </motion.div>
        </div>
      </div>
    );
  }

  // ── Loading ─────────────────────────────────────────────────────────────────
  if (sessionLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <Loader2 className="w-10 h-10 animate-spin text-cyan-400 mx-auto mb-3" />
          <p className="text-slate-500 dark:text-slate-400">Loading quiz…</p>
        </div>
      </div>
    );
  }

  // ── Quiz list screen ────────────────────────────────────────────────────────
  return (
    <div className="p-8">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-slate-900 dark:text-slate-100 mb-2">Quizzes</h1>
            <p className="text-slate-500 dark:text-slate-400">Test your knowledge and track your progress</p>
          </div>
          <motion.button
            whileHover={{ scale: 1.02, boxShadow: '0 8px 24px rgba(168,85,247,0.28)' }}
            whileTap={{ scale: 0.98 }}
            onClick={() => setShowAIModal(true)}
            className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl shadow-md font-medium"
          >
            <Sparkles className="w-5 h-5" />
            <span>Generate AI Quiz</span>
          </motion.button>
        </div>
      </motion.div>

      {/* Tabs */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
        className="flex gap-3 mb-8">
        {[
          { id: 'admin',   label: `Admin Quizzes (${adminQuizzes.length})`, icon: ClipboardList, gradient: 'from-cyan-500 to-purple-500' },
          { id: 'ai',      label: `AI-Generated (${aiQuizzes.length})`,     icon: Sparkles,      gradient: 'from-purple-500 to-pink-500' },
          { id: 'history', label: 'My AI History',                          icon: History,       gradient: 'from-pink-500 to-rose-500' },
        ].map(tab => (
          <motion.button key={tab.id} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
            onClick={() => setQuizType(tab.id as any)}
            className={`px-6 py-3 rounded-xl font-medium transition-all flex items-center gap-2 ${
              quizType === tab.id
                ? `bg-gradient-to-r ${tab.gradient} text-white shadow-md`
                : 'bg-white dark:bg-slate-800/50 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-700/50 border border-slate-200 dark:border-slate-700/50 shadow-sm'
            }`}>
            <tab.icon className="w-5 h-5" />
            <span>{tab.label}</span>
          </motion.button>
        ))}
      </motion.div>

      {/* History tab */}
      {quizType === 'history' && <HistoryPanel />}

      {/* Quiz list tabs */}
      {quizType !== 'history' && (
        <>
          {quizzesLoading && (
            <div className="flex justify-center py-12">
              <Loader2 className="w-8 h-8 animate-spin text-cyan-400" />
            </div>
          )}

          {!quizzesLoading && quizzes.length === 0 && (
            <div className="text-center py-16 text-slate-400">
              <ClipboardList className="w-12 h-12 mx-auto mb-3 opacity-40" />
              <p>No {quizType === 'ai' ? 'AI-generated' : 'admin'} quizzes available yet.</p>
              {quizType === 'ai' && (
                <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                  onClick={() => setShowAIModal(true)}
                  className="mt-4 px-6 py-2.5 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl text-sm font-medium">
                  Generate your first AI Quiz
                </motion.button>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {quizzes.map((quiz, index) => (
              <motion.div key={quiz.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.08 }}
                whileHover={{ y: -5, boxShadow: '0 12px 32px rgba(0,0,0,0.08)' }}
                className={`bg-white dark:bg-slate-800/50 backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-2xl p-6 shadow-sm dark:shadow-none hover:border-cyan-400/40 dark:hover:border-cyan-500/30 transition-all duration-200 ${
                  quiz.is_accepting_attempts ? 'cursor-pointer' : 'opacity-60 cursor-not-allowed'
                } group`}
                onClick={() => quiz.is_accepting_attempts && handleStartQuiz(quiz)}>
                <div className="flex items-center gap-4 mb-4">
                  <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                    quiz.type === 'ai' ? 'bg-gradient-to-br from-purple-100 to-pink-100 dark:from-purple-500/20 dark:to-pink-500/20'
                                      : 'bg-gradient-to-br from-cyan-100 to-purple-100 dark:from-cyan-500/20 dark:to-purple-500/20'
                  }`}>
                    {quiz.type === 'ai'
                      ? <Sparkles className="w-6 h-6 text-purple-500 dark:text-purple-400" />
                      : <ClipboardList className="w-6 h-6 text-cyan-500 dark:text-cyan-400" />}
                  </div>
                  <div className="flex-1 flex items-center gap-2 flex-wrap">
                    <span className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                      quiz.difficulty === 'Beginner'     ? 'bg-green-50 dark:bg-green-500/20 text-green-600 dark:text-green-400' :
                      quiz.difficulty === 'Intermediate' ? 'bg-cyan-50 dark:bg-cyan-500/20 text-cyan-600 dark:text-cyan-400' :
                      'bg-purple-50 dark:bg-purple-500/20 text-purple-600 dark:text-purple-400'
                    }`}>{quiz.difficulty}</span>
                    {quiz.type === 'ai' && (
                      <span className="px-2.5 py-1 rounded-lg text-xs font-medium bg-purple-50 dark:bg-purple-500/20 text-purple-600 dark:text-purple-400 flex items-center gap-1">
                        <Sparkles className="w-3 h-3" /> AI
                      </span>
                    )}
                    {!quiz.is_accepting_attempts && (
                      <span className="px-2.5 py-1 rounded-lg text-xs font-medium bg-slate-100 dark:bg-slate-700 text-slate-500">Unavailable</span>
                    )}
                  </div>
                </div>

                <h3 className="text-slate-900 dark:text-slate-100 font-semibold mb-2">{quiz.title}</h3>
                <p className="text-slate-500 dark:text-slate-400 text-sm mb-4">{quiz.description}</p>
                {quiz.source && (
                  <div className="flex items-center gap-2 text-slate-500 dark:text-slate-500 mb-4 text-xs">
                    <FileText className="w-4 h-4" /><span>{quiz.source}</span>
                  </div>
                )}
                <div className="flex items-center justify-between text-slate-500 dark:text-slate-400 mb-6">
                  <span>{quiz.questions} questions</span>
                  <span className="flex items-center gap-1"><Timer className="w-4 h-4" />{quiz.duration} min</span>
                </div>
                <motion.div whileHover={{ x: 4 }}
                  className={`flex items-center gap-2 transition-colors ${quiz.is_accepting_attempts ? 'text-cyan-400 group-hover:text-cyan-300' : 'text-slate-400'}`}>
                  <span>{quiz.is_accepting_attempts ? 'Start Quiz' : 'Not available'}</span>
                  {quiz.is_accepting_attempts && <ChevronRight className="w-5 h-5" />}
                </motion.div>
              </motion.div>
            ))}
          </div>

          {/* My Results */}
          {myResults.length > 0 && (
            <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mt-12">
              <h2 className="text-slate-900 dark:text-slate-100 text-lg font-semibold mb-4 flex items-center gap-2">
                <Award className="w-5 h-5 text-cyan-400" /> My Results
              </h2>
              <div className="space-y-3">
                {myResults.map((r) => {
                  const score = r.final_score ?? r.auto_score;
                  const pct   = Math.round((score / (r.total_marks || 1)) * 100);
                  const color = pct >= 80 ? 'text-green-400' : pct >= 60 ? 'text-amber-400' : 'text-red-400';
                  return (
                    <motion.div key={r.id} whileHover={{ y: -1 }}
                      className="flex items-center justify-between bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 rounded-xl px-5 py-4">
                      <div>
                        <p className="text-slate-900 dark:text-slate-100 font-medium text-sm">{r.quiz_title}</p>
                        <p className="text-slate-400 text-xs mt-0.5">{r.date}</p>
                      </div>
                      <div className="text-right">
                        <p className={`font-semibold ${color}`}>{score}/{r.total_marks}</p>
                        <p className={`text-xs ${color}`}>{pct}%</p>
                        {r.admin_marks !== null && (
                          <p className="text-xs text-cyan-400 mt-0.5">Instructor: {r.admin_marks}</p>
                        )}
                      </div>
                    </motion.div>
                  );
                })}
              </div>
            </motion.div>
          )}
        </>
      )}

      {/* AI Generate Modal */}
      <AnimatePresence>
        {showAIModal && (
          <AIGenerateModal
            onClose={() => setShowAIModal(false)}
            onStarted={handleAIQuizStarted}
          />
        )}
      </AnimatePresence>
    </div>
  );
}