import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Plus, Edit, Trash2, Eye, Award, X, CheckCircle2,
  ChevronDown, ChevronUp, BarChart2, ArrowUpDown, AlertTriangle,
  Upload, ToggleLeft, ToggleRight, Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
// 🔄 ADDED: real store
import { useQuizStore } from '../../store/quizStore';
import type { ApiResult, CreateQuestionPayload } from '../../services/quizService';
import { adminResultService } from '../../services/quizService';

// ─── Local UI Types (kept for component shape compatibility) ──────────────────

interface QuizOption { text: string }

interface QuizQuestion {
  id: string;          // temp id for new, or String(api_id) for existing
  apiId?: number;      // 🔄 ADDED: real backend ID if the question already exists
  text: string;
  options: QuizOption[];
  correctIndex: number;
}

interface QuizRecord {
  id: number;
  title: string;
  department: string;
  semester: number;    // 🔄 ADDED
  time_limit_minutes: number; // 🔄 ADDED
  questions: QuizQuestion[];
  attempts: number;
  avgScore: number;
  status: 'active' | 'draft';
  is_published: boolean; // 🔄 ADDED
}

// 🔄 ADDED: map backend ApiQuiz → local QuizRecord
function mapApiQuiz(q: any): QuizRecord {
  return {
    id: q.id,
    title: q.title,
    department: q.department,
    semester: q.semester,
    time_limit_minutes: q.time_limit_minutes,
    questions: [],            // loaded separately on edit
    attempts: 0,              // loaded from attempts endpoint
    avgScore: 0,              // computed from results
    status: q.is_published ? 'active' : 'draft',
    is_published: q.is_published,
  };
}

const OPTION_LETTERS = ['a', 'b', 'c', 'd'] as const;

// 🔄 ADDED: map local QuizQuestion → CreateQuestionPayload
function mapLocalQuestion(q: QuizQuestion): CreateQuestionPayload {
  return {
    question_text: q.text,
    option_a: q.options[0]?.text ?? '',
    option_b: q.options[1]?.text ?? '',
    option_c: q.options[2]?.text ?? '',
    option_d: q.options[3]?.text ?? '',
    correct_answer: OPTION_LETTERS[q.correctIndex],
    marks: 1,
  };
}

// 🔄 ADDED: map backend ApiQuestion → local QuizQuestion
function mapApiQuestion(q: any): QuizQuestion {
  const correctIndex = OPTION_LETTERS.indexOf(q.correct_answer as any);
  return {
    id: String(q.id),
    apiId: q.id,
    text: q.question_text,
    options: [
      { text: q.option_a },
      { text: q.option_b },
      { text: q.option_c },
      { text: q.option_d },
    ],
    correctIndex: correctIndex >= 0 ? correctIndex : 0,
  };
}

const DEPARTMENTS = ['Computer Science', 'Software Engineering'];

function newQuestion(): QuizQuestion {
  return {
    id: Date.now().toString(),
    text: '',
    options: [{ text: '' }, { text: '' }, { text: '' }, { text: '' }],
    correctIndex: 0,
  };
}

// ─── Quiz Form Modal ───────────────────────────────────────────────────────────

interface QuizModalProps {
  editing: QuizRecord | null;
  onClose: () => void;
  onSave: (
    data: Omit<QuizRecord, 'id' | 'attempts' | 'avgScore'>,
    questions: QuizQuestion[],
  ) => Promise<void>;
  isSaving: boolean;
}

function QuizModal({ editing, onClose, onSave, isSaving }: QuizModalProps) {
  const { fetchAdminQuestions, adminQuestions, questionsLoading } = useQuizStore();

  const [title, setTitle]         = useState(editing?.title ?? '');
  const [department, setDept]     = useState(editing?.department ?? 'Computer Science');
  const [semester, setSemester]   = useState(String(editing?.semester ?? '1'));
  const [timeLimit, setTimeLimit] = useState(String(editing?.time_limit_minutes ?? '30'));
  const [status, setStatus]       = useState<'active' | 'draft'>(editing?.status ?? 'draft');
  const [questions, setQuestions] = useState<QuizQuestion[]>([newQuestion()]);
  const [expandedQ, setExpandedQ] = useState<string | null>(null);
  const [errors, setErrors]       = useState<any>({});
  // 🔄 ADDED: document import state
  const [importFile, setImportFile]         = useState<File | null>(null);
  const [importLoading, setImportLoading]   = useState(false);

  // 🔄 ADDED: fetch existing questions when editing
  useEffect(() => {
    if (editing?.id) {
      fetchAdminQuestions(editing.id).then(() => {
        /* state will update via store */
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editing?.id]);

  // 🔄 ADDED: sync adminQuestions → local questions state when loaded
  useEffect(() => {
    if (editing?.id && adminQuestions.length > 0 && !questionsLoading) {
      setQuestions(adminQuestions.map(mapApiQuestion));
      setExpandedQ(String(adminQuestions[0]?.id));
    }
  }, [adminQuestions, questionsLoading, editing?.id]);

  const addQuestion = () => {
    const q = newQuestion();
    setQuestions(prev => [...prev, q]);
    setExpandedQ(q.id);
  };

  const removeQuestion = (id: string) => setQuestions(prev => prev.filter(q => q.id !== id));
  const updateQuestion = (id: string, text: string) =>
    setQuestions(prev => prev.map(q => q.id === id ? { ...q, text } : q));
  const updateOption = (qId: string, oIdx: number, text: string) =>
    setQuestions(prev => prev.map(q => q.id === qId ? { ...q, options: q.options.map((o, i) => i === oIdx ? { text } : o) } : q));
  const setCorrect = (qId: string, idx: number) =>
    setQuestions(prev => prev.map(q => q.id === qId ? { ...q, correctIndex: idx } : q));

  // 🔄 ADDED: import questions from document via AI
  const handleDocImport = async () => {
    if (!editing?.id || !importFile) return;
    setImportLoading(true);
    try {
      await adminResultService.importDocument(editing.id, importFile, 10);
      await fetchAdminQuestions(editing.id);
      toast.success('Questions imported from document!');
      setImportFile(null);
    } catch {
      toast.error('Document import failed. Check the file and try again.');
    } finally {
      setImportLoading(false);
    }
  };

  const submit = async () => {
    const errs: any = {};
    if (!title.trim()) errs.title = 'Title is required';
    if (questions.some(q => !q.text.trim())) errs.questions = 'All question texts are required';
    if (questions.some(q => q.options.some(o => !o.text.trim()))) errs.options = 'All option fields must be filled';
    if (Object.keys(errs).length) { setErrors(errs); return; }
    await onSave(
      {
        title,
        department,
        semester: Number(semester),
        time_limit_minutes: Number(timeLimit),
        status,
        is_published: status === 'active',
        questions: [],
      },
      questions,
    );
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}>
      <motion.div initial={{ opacity: 0, scale: 0.94, y: 24 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94 }} transition={{ type: 'spring', stiffness: 320, damping: 28 }}
        onClick={e => e.stopPropagation()}
        className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">

        {/* Header — kept exactly as original */}
        <div className="p-6 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-purple-500 flex items-center justify-center">
              <Award className="w-5 h-5 text-white" />
            </div>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">{editing ? 'Edit Quiz' : 'Create Quiz'}</h2>
          </div>
          <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={onClose}
            className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 flex items-center justify-center transition-colors">
            <X className="w-4 h-4 text-slate-600 dark:text-slate-400" />
          </motion.button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Quiz Title <span className="text-red-400">*</span></label>
            <input value={title} onChange={e => { setTitle(e.target.value); setErrors((er: any) => ({ ...er, title: '' })); }}
              placeholder="e.g. Data Structures Final"
              className={`w-full bg-slate-50 dark:bg-slate-900/50 border ${errors.title ? 'border-red-500' : 'border-slate-300 dark:border-slate-600/50'} rounded-lg px-4 py-2.5 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all`} />
            {errors.title && <p className="text-red-400 text-xs mt-1">{errors.title}</p>}
          </div>

          {/* Dept + Semester + Time + Status */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Department</label>
              <select value={department} onChange={e => setDept(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-300 dark:border-slate-600/50 rounded-lg px-4 py-2.5 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all">
                {DEPARTMENTS.map(d => <option key={d}>{d}</option>)}
              </select>
            </div>
            {/* 🔄 ADDED: Semester field */}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Semester</label>
              <select value={semester} onChange={e => setSemester(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-300 dark:border-slate-600/50 rounded-lg px-4 py-2.5 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all">
                {Array.from({ length: 8 }, (_, i) => i + 1).map(s => <option key={s} value={s}>Semester {s}</option>)}
              </select>
            </div>
            {/* 🔄 ADDED: Time limit field */}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Time Limit (minutes)</label>
              <input type="number" min="5" max="180" value={timeLimit} onChange={e => setTimeLimit(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-300 dark:border-slate-600/50 rounded-lg px-4 py-2.5 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Status</label>
              <select value={status} onChange={e => setStatus(e.target.value as any)}
                className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-300 dark:border-slate-600/50 rounded-lg px-4 py-2.5 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all">
                <option value="active">Active (Published)</option>
                <option value="draft">Draft (Hidden)</option>
              </select>
            </div>
          </div>

          {/* 🔄 ADDED: Document import (only when editing an existing quiz) */}
          {editing && (
            <div className="border border-dashed border-slate-300 dark:border-slate-600 rounded-xl p-4">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-300 mb-2 flex items-center gap-2">
                <Upload className="w-4 h-4 text-cyan-500" />
                Import Questions from Document (AI)
              </p>
              <div className="flex gap-2">
                <input type="file" accept=".pdf,.doc,.docx"
                  onChange={e => setImportFile(e.target.files?.[0] ?? null)}
                  className="flex-1 text-sm text-slate-500 file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-sm file:font-medium file:bg-cyan-50 file:text-cyan-700 hover:file:bg-cyan-100 dark:file:bg-cyan-900/30 dark:file:text-cyan-400" />
                <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
                  onClick={handleDocImport} disabled={!importFile || importLoading}
                  className="px-4 py-2 bg-cyan-500/20 text-cyan-400 rounded-lg hover:bg-cyan-500/30 transition-all text-sm disabled:opacity-50 flex items-center gap-1.5">
                  {importLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}
                  {importLoading ? 'Importing…' : 'Import'}
                </motion.button>
              </div>
              {importFile && !importLoading && <p className="text-xs text-slate-400 mt-1.5">📎 {importFile.name}</p>}
            </div>
          )}

          {/* Questions — kept exactly as original */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-medium text-slate-700 dark:text-slate-300">Questions ({questions.length})</label>
              <motion.button whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }} onClick={addQuestion}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-cyan-500/20 text-cyan-400 rounded-lg hover:bg-cyan-500/30 transition-colors text-sm">
                <Plus className="w-3.5 h-3.5" /> Add Question
              </motion.button>
            </div>
            {(errors.questions || errors.options) && (
              <p className="text-red-400 text-xs mb-2">{errors.questions || errors.options}</p>
            )}
            {/* 🔄 ADDED: loading state while questions fetch */}
            {questionsLoading && editing && (
              <div className="flex justify-center py-4">
                <Loader2 className="w-5 h-5 animate-spin text-cyan-400" />
              </div>
            )}
            <div className="space-y-3">
              {questions.map((q, qi) => (
                <div key={q.id} className="border border-slate-200 dark:border-slate-700/50 rounded-xl overflow-hidden">
                  <div className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-900/30 cursor-pointer"
                    onClick={() => setExpandedQ(expandedQ === q.id ? null : q.id)}>
                    <span className="w-6 h-6 rounded-full bg-gradient-to-br from-cyan-500/40 to-purple-500/40 flex items-center justify-center text-xs text-slate-300 flex-shrink-0">{qi + 1}</span>
                    <input value={q.text} onChange={e => { updateQuestion(q.id, e.target.value); e.stopPropagation(); }}
                      onClick={e => e.stopPropagation()}
                      placeholder={`Question ${qi + 1} text…`}
                      className="flex-1 bg-transparent text-slate-900 dark:text-slate-100 placeholder-slate-400 text-sm focus:outline-none" />
                    <div className="flex items-center gap-1 flex-shrink-0">
                      {questions.length > 1 && (
                        <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                          onClick={e => { e.stopPropagation(); removeQuestion(q.id); }}
                          className="w-6 h-6 flex items-center justify-center text-slate-400 hover:text-red-400 transition-colors">
                          <Trash2 className="w-3.5 h-3.5" />
                        </motion.button>
                      )}
                      {expandedQ === q.id ? <ChevronUp className="w-4 h-4 text-slate-400" /> : <ChevronDown className="w-4 h-4 text-slate-400" />}
                    </div>
                  </div>
                  <AnimatePresence>
                    {expandedQ === q.id && (
                      <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}
                        className="p-3 pt-0 bg-white dark:bg-slate-800 space-y-2 overflow-hidden">
                        <p className="text-xs text-slate-500 mt-3 mb-2">Options — click the circle to mark correct answer</p>
                        {q.options.map((opt, oi) => (
                          <div key={oi} className="flex items-center gap-2">
                            <button onClick={() => setCorrect(q.id, oi)}
                              className={`w-5 h-5 rounded-full border-2 flex-shrink-0 transition-all ${q.correctIndex === oi ? 'border-green-500 bg-green-500' : 'border-slate-400 dark:border-slate-600'}`}>
                              {q.correctIndex === oi && <CheckCircle2 className="w-full h-full text-white" />}
                            </button>
                            <input value={opt.text} onChange={e => updateOption(q.id, oi, e.target.value)}
                              placeholder={`Option ${String.fromCharCode(65 + oi)}`}
                              className={`flex-1 bg-slate-50 dark:bg-slate-900/50 border rounded-lg px-3 py-1.5 text-sm text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 transition-all ${q.correctIndex === oi ? 'border-green-500/50 focus:ring-green-500/30' : 'border-slate-200 dark:border-slate-700/50 focus:ring-cyan-500/40'}`} />
                          </div>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer — kept exactly as original */}
        <div className="p-6 border-t border-slate-200 dark:border-slate-700 flex gap-3 flex-shrink-0">
          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} onClick={onClose}
            className="flex-1 px-5 py-2.5 bg-slate-100 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">
            Cancel
          </motion.button>
          <motion.button whileHover={{ scale: 1.02, boxShadow: '0 8px 24px rgba(6,182,212,0.25)' }} whileTap={{ scale: 0.97 }}
            onClick={submit} disabled={isSaving}
            className="flex-1 px-5 py-2.5 bg-gradient-to-r from-cyan-500 to-purple-500 text-white rounded-lg font-medium shadow-md flex items-center justify-center gap-2 transition-all disabled:opacity-60">
            {isSaving
              ? <><Loader2 className="w-4 h-4 animate-spin" /> Saving…</>
              : <><CheckCircle2 className="w-4 h-4" /> {editing ? 'Save Changes' : 'Create Quiz'}</>
            }
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Results Modal ─────────────────────────────────────────────────────────────

interface ResultsModalProps { quiz: QuizRecord; onClose: () => void }

function ResultsModal({ quiz, onClose }: ResultsModalProps) {
  // 🔄 CHANGED: fetch real results from API
  const { adminResults, resultsLoading, fetchResults, setAdminMarks } = useQuizStore();
  const [sortField, setSortField] = useState<'score' | 'date' | 'name'>('score');
  const [sortDir, setSortDir]     = useState<'asc' | 'desc'>('desc');
  // 🔄 ADDED: inline marks editing
  const [editingMarks, setEditingMarks]   = useState<{ [resultId: number]: string }>({});
  const [savingMarks, setSavingMarks]     = useState<{ [resultId: number]: boolean }>({});

  useEffect(() => {
    fetchResults(quiz.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quiz.id]);

  const toggleSort = (field: typeof sortField) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('desc'); }
  };

  // 🔄 CHANGED: sort real API results
  const sorted = [...adminResults].sort((a, b) => {
    let cmp = 0;
    if (sortField === 'score') cmp = (a.final_score ?? a.auto_score) - (b.final_score ?? b.auto_score);
    else if (sortField === 'date') cmp = a.date.localeCompare(b.date);
    else cmp = a.student_username.localeCompare(b.student_username);
    return sortDir === 'asc' ? cmp : -cmp;
  });

  const avg = sorted.length
    ? Math.round(sorted.reduce((s, r) => s + ((r.final_score ?? r.auto_score) / (r.total_marks || 1)) * 100, 0) / sorted.length)
    : 0;

  // 🔄 ADDED: save admin marks inline
  const handleSaveMarks = async (result: ApiResult) => {
    const val = parseFloat(editingMarks[result.id] ?? '');
    if (isNaN(val)) return;
    setSavingMarks(m => ({ ...m, [result.id]: true }));
    try {
      await setAdminMarks(result.id, val);
      toast.success(`Marks updated for ${result.student_username}`);
      setEditingMarks(m => { const n = { ...m }; delete n[result.id]; return n; });
    } catch {
      toast.error('Failed to update marks.');
    } finally {
      setSavingMarks(m => ({ ...m, [result.id]: false }));
    }
  };

  const SortBtn = ({ field, label }: { field: typeof sortField; label: string }) => (
    <button onClick={() => toggleSort(field)} className="flex items-center gap-1 hover:text-cyan-400 transition-colors group">
      {label}
      <ArrowUpDown className={`w-3.5 h-3.5 transition-colors ${sortField === field ? 'text-cyan-400' : 'text-slate-600 group-hover:text-cyan-400'}`} />
    </button>
  );

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}>
      <motion.div initial={{ opacity: 0, scale: 0.94, y: 24 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94 }} transition={{ type: 'spring', stiffness: 320, damping: 28 }}
        onClick={e => e.stopPropagation()}
        className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">

        <div className="p-6 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between flex-shrink-0">
          <div>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <BarChart2 className="w-5 h-5 text-cyan-400" /> Quiz Results
            </h2>
            <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">{quiz.title}</p>
          </div>
          <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={onClose}
            className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 flex items-center justify-center transition-colors">
            <X className="w-4 h-4 text-slate-600 dark:text-slate-400" />
          </motion.button>
        </div>

        {/* Stats strip — kept exactly as original, data from API */}
        <div className="px-6 py-4 bg-slate-50 dark:bg-slate-900/30 border-b border-slate-200 dark:border-slate-700 flex gap-6 flex-shrink-0">
          {[
            { label: 'Results', value: sorted.length, color: 'text-slate-900 dark:text-slate-100' },
            { label: 'Avg Score', value: `${avg}%`, color: 'text-cyan-600 dark:text-cyan-400' },
            {
              label: 'Highest',
              value: sorted.length ? `${Math.max(...sorted.map(r => Math.round((r.final_score ?? r.auto_score) / (r.total_marks || 1) * 100)))}%` : '—',
              color: 'text-green-600 dark:text-green-400',
            },
            {
              label: 'Lowest',
              value: sorted.length ? `${Math.min(...sorted.map(r => Math.round((r.final_score ?? r.auto_score) / (r.total_marks || 1) * 100)))}%` : '—',
              color: 'text-amber-600 dark:text-amber-400',
            },
          ].map(s => (
            <div key={s.label}>
              <div className={`text-xl font-semibold ${s.color}`}>{s.value}</div>
              <div className="text-slate-500 text-xs">{s.label}</div>
            </div>
          ))}
        </div>

        <div className="overflow-y-auto flex-1">
          {/* 🔄 ADDED: loading state */}
          {resultsLoading && (
            <div className="flex justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-cyan-400" />
            </div>
          )}
          {!resultsLoading && sorted.length === 0 && (
            <div className="text-center py-12 text-slate-400 text-sm">No results yet for this quiz.</div>
          )}
          {!resultsLoading && sorted.length > 0 && (
            <table className="w-full">
              <thead className="sticky top-0 bg-slate-50 dark:bg-slate-900/60">
                <tr className="border-b border-slate-200 dark:border-slate-700">
                  <th className="text-left p-4 text-slate-400 text-sm font-medium"><SortBtn field="name" label="Student" /></th>
                  <th className="text-left p-4 text-slate-400 text-sm font-medium"><SortBtn field="score" label="Auto Score" /></th>
                  {/* 🔄 ADDED: admin marks column */}
                  <th className="text-left p-4 text-slate-400 text-sm font-medium">Admin Marks</th>
                  <th className="text-left p-4 text-slate-400 text-sm font-medium hidden sm:table-cell"><SortBtn field="date" label="Date" /></th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((r, i) => {
                  const score = r.final_score ?? r.auto_score;
                  const pct   = Math.round(score / (r.total_marks || 1) * 100);
                  const color    = pct >= 80 ? 'text-green-400' : pct >= 60 ? 'text-amber-400' : 'text-red-400';
                  const barColor = pct >= 80 ? 'bg-green-500' : pct >= 60 ? 'bg-amber-500' : 'bg-red-500';
                  const editing  = editingMarks[r.id] !== undefined;
                  return (
                    <motion.tr key={r.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}
                      className="border-b border-slate-100 dark:border-slate-700/30 hover:bg-slate-50 dark:hover:bg-slate-700/20 transition-colors">
                      <td className="p-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-500 to-purple-500 flex items-center justify-center text-white text-xs font-semibold flex-shrink-0">
                            {r.student_username[0].toUpperCase()}
                          </div>
                          <div>
                            <p className="text-slate-900 dark:text-slate-100 text-sm font-medium">{r.student_username}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <span className={`font-semibold text-sm ${color}`}>{score}/{r.total_marks}</span>
                          <div className="flex-1 h-1.5 bg-slate-200 dark:bg-slate-700 rounded-full overflow-hidden w-16">
                            <div className={`h-full ${barColor} rounded-full`} style={{ width: `${pct}%` }} />
                          </div>
                          <span className={`text-xs ${color}`}>{pct}%</span>
                        </div>
                      </td>
                      {/* 🔄 ADDED: inline admin marks input */}
                      <td className="p-4">
                        <div className="flex items-center gap-2">
                          <input
                            type="number" min="0" max={r.total_marks} step="0.5"
                            value={editing ? editingMarks[r.id] : (r.admin_marks ?? '')}
                            placeholder="—"
                            onChange={e => setEditingMarks(m => ({ ...m, [r.id]: e.target.value }))}
                            className="w-20 bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-sm text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50"
                          />
                          {editing && (
                            <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                              onClick={() => handleSaveMarks(r)} disabled={savingMarks[r.id]}
                              className="px-2 py-1 bg-green-500/20 text-green-400 rounded-lg text-xs hover:bg-green-500/30 transition-all disabled:opacity-50">
                              {savingMarks[r.id] ? '…' : '✓'}
                            </motion.button>
                          )}
                        </div>
                      </td>
                      <td className="p-4 text-slate-400 text-sm hidden sm:table-cell">{r.date}</td>
                    </motion.tr>
                  );
                })}
              </tbody>
            </table>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Delete Confirm ─── kept exactly as original ──────────────────────────────

function DeleteQuizModal({ quiz, onCancel, onConfirm }: { quiz: QuizRecord; onCancel: () => void; onConfirm: () => void }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onCancel}>
      <motion.div initial={{ opacity: 0, scale: 0.93, y: 16 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.93 }} transition={{ type: 'spring', stiffness: 360, damping: 28 }}
        onClick={e => e.stopPropagation()}
        className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
        <div className="h-1.5 bg-gradient-to-r from-red-500 to-rose-500" />
        <div className="p-6 text-center">
          <motion.div animate={{ rotate: [0, -4, 4, -3, 0] }} transition={{ duration: 0.45, delay: 0.1 }}
            className="w-14 h-14 rounded-2xl bg-red-100 dark:bg-red-500/15 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-7 h-7 text-red-500" />
          </motion.div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 mb-1">Delete Quiz?</h3>
          <p className="text-slate-400 text-sm mb-1">You are about to delete:</p>
          <p className="text-slate-800 dark:text-slate-200 font-medium text-sm mb-5">"{quiz.title}"</p>
          <div className="flex gap-3">
            <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} onClick={onCancel}
              className="flex-1 px-4 py-2.5 bg-slate-100 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors">Cancel</motion.button>
            <motion.button whileHover={{ scale: 1.03, boxShadow: '0 6px 20px rgba(239,68,68,0.35)' }} whileTap={{ scale: 0.97 }} onClick={onConfirm}
              className="flex-1 px-4 py-2.5 bg-gradient-to-r from-red-500 to-rose-500 text-white rounded-lg font-medium shadow-md transition-all">Delete</motion.button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function AdminQuizManagement() {
  // 🔄 CHANGED: all data from quizStore (was: useState with INITIAL_QUIZZES)
  const {
    quizzes: apiQuizzes,
    quizzesLoading,
    adminQuestions,
    createQuiz,
    updateQuiz,
    deleteQuiz,
    togglePublish,
    fetchQuizzes,
  } = useQuizStore();

  // 🔄 CHANGED: local display quizzes mapped from API
  const quizzes: QuizRecord[] = apiQuizzes.map(mapApiQuiz);

  const [showCreate, setShowCreate]     = useState(false);
  const [editingQuiz, setEditingQuiz]   = useState<QuizRecord | null>(null);
  const [viewResults, setViewResults]   = useState<QuizRecord | null>(null);
  const [deletingQuiz, setDeletingQuiz] = useState<QuizRecord | null>(null);
  const [isSaving, setIsSaving]         = useState(false); // 🔄 ADDED

  // 🔄 CHANGED: load quizzes from API on mount (was: INITIAL_QUIZZES constant)
  useEffect(() => {
    fetchQuizzes();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // 🔄 CHANGED: handleSave calls store.createQuiz / store.updateQuiz
  const handleSave = async (
    data: Omit<QuizRecord, 'id' | 'attempts' | 'avgScore'>,
    localQuestions: QuizQuestion[],
  ) => {
    setIsSaving(true);
    try {
      const payload = {
        title: data.title,
        description: '',
        department: data.department,
        semester: data.semester,
        time_limit_minutes: data.time_limit_minutes,
        is_published: data.is_published,
      };
      const questionPayloads = localQuestions.map(mapLocalQuestion);

      if (editingQuiz) {
        const existingIds = localQuestions.map(q => q.apiId ?? 0).filter(Boolean);
        await updateQuiz(editingQuiz.id, payload, questionPayloads, existingIds);
        toast.success('Quiz updated');
        setEditingQuiz(null);
      } else {
        await createQuiz(payload, questionPayloads);
        toast.success('Quiz created');
        setShowCreate(false);
      }
    } catch {
      toast.error('Failed to save quiz. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  // 🔄 CHANGED: handleDelete calls store.deleteQuiz
  const handleDelete = async () => {
    if (!deletingQuiz) return;
    try {
      await deleteQuiz(deletingQuiz.id);
      toast.success('Quiz deleted');
    } catch {
      toast.error('Failed to delete quiz.');
    } finally {
      setDeletingQuiz(null);
    }
  };

  // 🔄 ADDED: toggle publish/unpublish
  const handleTogglePublish = async (quiz: QuizRecord) => {
    try {
      await togglePublish(quiz.id);
      toast.success(quiz.is_published ? 'Quiz unpublished' : 'Quiz published');
    } catch {
      toast.error('Failed to update status.');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header — kept exactly as original */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-slate-900 dark:text-slate-100 text-xl font-semibold">Quiz Management</h3>
          {/* 🔄 CHANGED: totals from API */}
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
            {quizzesLoading ? 'Loading…' : `${quizzes.length} quizzes`}
          </p>
        </div>
        <motion.button whileHover={{ scale: 1.03, boxShadow: '0 8px 24px rgba(6,182,212,0.28)' }} whileTap={{ scale: 0.97 }}
          onClick={() => setShowCreate(true)}
          className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-purple-500 text-white rounded-xl shadow-lg flex items-center gap-2 font-medium transition-all cursor-pointer">
          <Plus className="w-5 h-5" /> Create Quiz
        </motion.button>
      </div>

      {/* 🔄 ADDED: loading skeleton */}
      {quizzesLoading && (
        <div className="space-y-4">
          {[1, 2].map(i => (
            <div key={i} className="bg-white dark:bg-slate-800/50 rounded-2xl p-6 animate-pulse h-48" />
          ))}
        </div>
      )}

      {/* Quiz list — kept exactly as original */}
      <div className="space-y-4">
        <AnimatePresence>
          {quizzes.map(quiz => (
            <motion.div key={quiz.id} layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.96 }}
              whileHover={{ y: -2, boxShadow: '0 8px 24px rgba(0,0,0,0.07)' }}
              className="bg-white dark:bg-slate-800/50 backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-2xl p-6 shadow-sm dark:shadow-none hover:border-cyan-400/40 dark:hover:border-cyan-500/30 transition-all duration-200">
              <div className="flex items-start justify-between mb-4">
                <div>
                  <h4 className="text-slate-900 dark:text-slate-100 text-lg font-semibold mb-1">{quiz.title}</h4>
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-slate-600 dark:text-slate-400 text-sm">{quiz.department}</span>
                    <span className="text-slate-400 dark:text-slate-600">·</span>
                    {/* 🔄 CHANGED: show total_questions from API */}
                    <span className="text-slate-500 text-sm">
                      {apiQuizzes.find(q => q.id === quiz.id)?.total_questions ?? 0} questions
                    </span>
                    <span className="text-slate-400 dark:text-slate-600">·</span>
                    <span className="text-slate-500 text-sm">Sem {quiz.semester}</span>
                    <span className="text-slate-400 dark:text-slate-600">·</span>
                    <span className="text-slate-500 text-sm">{quiz.time_limit_minutes} min</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {/* 🔄 ADDED: publish toggle button */}
                  <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                    onClick={() => handleTogglePublish(quiz)}
                    className={`p-1.5 rounded-lg transition-colors ${quiz.is_published ? 'text-green-400 hover:bg-green-500/10' : 'text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700'}`}
                    title={quiz.is_published ? 'Unpublish' : 'Publish'}>
                    {quiz.is_published ? <ToggleRight className="w-5 h-5" /> : <ToggleLeft className="w-5 h-5" />}
                  </motion.button>
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${
                    quiz.status === 'active'
                      ? 'bg-green-50 dark:bg-green-500/20 text-green-600 dark:text-green-400 border border-green-200 dark:border-green-500/30'
                      : 'bg-amber-50 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400 border border-amber-200 dark:border-amber-500/30'
                  }`}>{quiz.status}</span>
                </div>
              </div>

              {/* Stats — kept exactly as original */}
              <div className="grid grid-cols-3 gap-4 mb-5">
                {[
                  { label: 'Questions', val: apiQuizzes.find(q => q.id === quiz.id)?.total_questions ?? 0, color: 'text-slate-900 dark:text-slate-100' },
                  { label: 'Total Marks', val: apiQuizzes.find(q => q.id === quiz.id)?.total_marks ?? 0, color: 'text-slate-900 dark:text-slate-100' },
                  { label: 'Time Limit', val: `${quiz.time_limit_minutes}m`, color: 'text-cyan-600 dark:text-cyan-400' },
                ].map(s => (
                  <div key={s.label} className="bg-slate-50 dark:bg-slate-900/50 rounded-xl p-3">
                    <div className="text-slate-500 dark:text-slate-400 text-xs mb-1">{s.label}</div>
                    <div className={`text-xl font-semibold ${s.color}`}>{s.val}</div>
                  </div>
                ))}
              </div>

              {/* Action buttons — kept exactly as original */}
              <div className="flex gap-2">
                <motion.button whileHover={{ scale: 1.02, boxShadow: '0 4px 12px rgba(100,116,139,0.2)' }} whileTap={{ scale: 0.97 }}
                  onClick={() => setViewResults(quiz)}
                  className="flex-1 px-4 py-2 bg-slate-700/50 text-slate-300 rounded-lg hover:bg-slate-700 transition-all text-sm flex items-center justify-center gap-2 cursor-pointer">
                  <Eye className="w-4 h-4" /> View Results
                </motion.button>
                <motion.button whileHover={{ scale: 1.02, boxShadow: '0 4px 12px rgba(6,182,212,0.15)' }} whileTap={{ scale: 0.97 }}
                  onClick={() => setEditingQuiz(quiz)}
                  className="flex-1 px-4 py-2 bg-cyan-500/20 text-cyan-400 rounded-lg hover:bg-cyan-500/30 transition-all text-sm flex items-center justify-center gap-2 cursor-pointer">
                  <Edit className="w-4 h-4" /> Edit
                </motion.button>
                <motion.button whileHover={{ scale: 1.04, boxShadow: '0 4px 12px rgba(239,68,68,0.2)' }} whileTap={{ scale: 0.96 }}
                  onClick={() => setDeletingQuiz(quiz)}
                  className="px-4 py-2 bg-red-500/20 text-red-400 rounded-lg hover:bg-red-500/30 transition-all text-sm cursor-pointer">
                  <Trash2 className="w-4 h-4" />
                </motion.button>
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* Modals — kept exactly as original */}
      <AnimatePresence>
        {(showCreate || editingQuiz) && (
          <QuizModal key="quiz-modal" editing={editingQuiz}
            onClose={() => { setShowCreate(false); setEditingQuiz(null); }}
            onSave={handleSave}
            isSaving={isSaving} />
        )}
        {viewResults && <ResultsModal key="results-modal" quiz={viewResults} onClose={() => setViewResults(null)} />}
        {deletingQuiz && <DeleteQuizModal key="del-modal" quiz={deletingQuiz} onCancel={() => setDeletingQuiz(null)} onConfirm={handleDelete} />}
      </AnimatePresence>
    </div>
  );
}
