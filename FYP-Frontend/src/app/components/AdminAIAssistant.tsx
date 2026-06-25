// src/app/components/AdminAIAssistant.tsx
import { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Bot, Send, User, Sparkles, TrendingUp, AlertTriangle,
  Activity, FileBarChart, UserX, RotateCcw, Copy, Check,
  Paperclip, X, FileText, Image, File, Plus, Trash2,
  MessageSquare, ChevronLeft, ChevronRight, Loader2,
  BarChart2, Brain, MessageCircle, Clock,
} from 'lucide-react';
import { toast } from 'sonner';
import { useChatbotStore } from '../../store/chatbotStore';
import type { AdminSessionType } from '../../types/chatbot';

// ── Session type config ───────────────────────────────────────────────────────
const SESSION_TYPES: {
  key:         AdminSessionType;
  label:       string;
  icon:        React.ElementType;
  color:       string;
  description: string;
}[] = [
  { key: 'analytics',   label: 'Analytics',    icon: BarChart2,      color: 'text-cyan-500',   description: 'Platform usage & trends'     },
  { key: 'performance', label: 'Performance',  icon: TrendingUp,     color: 'text-green-500',  description: 'Student performance insights' },
  { key: 'report',      label: 'Reports',      icon: FileBarChart,   color: 'text-blue-500',   description: 'Generate platform reports'    },
  { key: 'weak_topics', label: 'Weak Topics',  icon: AlertTriangle,  color: 'text-amber-500',  description: 'Find knowledge gaps'          },
  { key: 'feedback',    label: 'Feedback',     icon: MessageCircle,  color: 'text-purple-500', description: 'Summarize reviews'            },
  { key: 'data_upload', label: 'File Upload',  icon: Paperclip,      color: 'text-pink-500',   description: 'Upload & analyze data'        },
];

const SUGGESTIONS = [
  { icon: TrendingUp,    label: 'Analyze student performance', type: 'performance' as AdminSessionType, prompt: 'Analyze overall student performance and provide key insights.'              },
  { icon: AlertTriangle, label: 'Show weak topics',            type: 'weak_topics' as AdminSessionType, prompt: 'Which topics have the lowest student performance or highest failure rates?' },
  { icon: Activity,      label: 'Summarize platform activity', type: 'analytics'   as AdminSessionType, prompt: 'Give me a summary of recent platform activity.'                            },
  { icon: FileBarChart,  label: 'Generate admin report',       type: 'report'      as AdminSessionType, prompt: 'Generate a comprehensive admin report for this month.'                     },
  { icon: UserX,         label: 'Low-performing students',     type: 'performance' as AdminSessionType, prompt: 'Identify students consistently underperforming who need intervention.'     },
];

const MAX_FILE_MB  = 10;
const ACCEPTED     = '.csv,.txt,.json,.xlsx,.pdf,.doc,.docx,.png,.jpg,.jpeg';

// ── Attachment type ───────────────────────────────────────────────────────────
interface Attachment {
  id:      string;
  name:    string;
  type:    string;
  size:    number;
  file:    File;
  preview?: string;
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function fileIcon(type: string) {
  if (type.startsWith('image/'))       return <Image    className="w-3.5 h-3.5" />;
  if (type === 'application/pdf')      return <FileText className="w-3.5 h-3.5" />;
  return <File className="w-3.5 h-3.5" />;
}

function fmtDate(iso: string) {
  const d         = new Date(iso);
  const today     = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (d.toDateString() === today.toDateString())     return 'Today';
  if (d.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
}

// ── Inline markdown bold renderer ─────────────────────────────────────────────
function InlineBold({ text }: { text: string }) {
  return (
    <>
      {text.split(/\*\*(.*?)\*\*/g).map((p, i) =>
        i % 2 === 1
          ? <strong key={i} className="text-slate-100 font-semibold">{p}</strong>
          : <span key={i}>{p}</span>
      )}
    </>
  );
}

function MessageContent({ content }: { content: string }) {
  return (
    <div className="space-y-1 text-sm">
      {content.split('\n').map((line, i) => {
        if (line.startsWith('**') && line.endsWith('**') && line.slice(2, -2).indexOf('**') === -1)
          return <p key={i} className="text-slate-100 font-semibold mt-2 first:mt-0">{line.slice(2, -2)}</p>;
        if (line.startsWith('---'))
          return <hr key={i} className="border-slate-700/50 my-2" />;
        if (line.startsWith('- ') || line.startsWith('✅')) {
          const bullet = line.startsWith('✅') ? '✅' : '•';
          const text   = line.replace(/^[-✅]\s*/, '');
          return (
            <div key={i} className="flex gap-2 items-start py-0.5">
              <span className="text-purple-400 flex-shrink-0 mt-0.5">{bullet}</span>
              <span className="text-slate-300 leading-relaxed"><InlineBold text={text} /></span>
            </div>
          );
        }
        if (/^\d+\./.test(line))
          return <p key={i} className="text-slate-300 py-0.5 leading-relaxed"><InlineBold text={line} /></p>;
        if (line.trim() === '') return <div key={i} className="h-1" />;
        return <p key={i} className="text-slate-300 leading-relaxed"><InlineBold text={line} /></p>;
      })}
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function AdminAIAssistant() {
  const {
    sessions, activeSession,
    isLoadingSessions, isLoadingMessages, isSending, error,
    fetchSessions, loadSession, createSession,
    deleteSession, clearSession, adminSend,
    adminUploadFile, adminGenerateReport, clearError,
  } = useChatbotStore();

  const [input,         setInput]         = useState('');
  const [sessionType,   setSessionType]   = useState<AdminSessionType>('analytics');
  const [attachments,   setAttachments]   = useState<Attachment[]>([]);
  const [historyOpen,   setHistoryOpen]   = useState(true);
  const [copiedId,      setCopiedId]      = useState<string | null>(null);
  const bottomRef   = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // ── Boot ──────────────────────────────────────────────────────
  useEffect(() => { fetchSessions(); }, [fetchSessions]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeSession?.messages, isSending]);

  useEffect(() => {
    if (error) { toast.error(error); clearError(); }
  }, [error, clearError]);

  const displayMessages = activeSession?.messages ?? [];

  // ── File handling ─────────────────────────────────────────────
  const handleFiles = (files: FileList | null) => {
    if (!files) return;
    const next: Attachment[] = [];
    Array.from(files).forEach(file => {
      if (file.size > MAX_FILE_MB * 1024 * 1024) {
        toast.error(`${file.name} exceeds ${MAX_FILE_MB} MB`);
        return;
      }
      const att: Attachment = {
        id: `f-${Date.now()}-${Math.random()}`,
        name: file.name, type: file.type, size: file.size, file,
      };
      if (file.type.startsWith('image/')) {
        const reader = new FileReader();
        reader.onload = e => setAttachments(prev =>
          prev.map(a => a.id === att.id ? { ...a, preview: e.target?.result as string } : a)
        );
        reader.readAsDataURL(file);
      }
      next.push(att);
    });
    setAttachments(prev => [...prev, ...next]);
    if (fileInputRef.current) fileInputRef.current.value = '';
    // Auto-switch to data_upload type when file is added
    setSessionType('data_upload');
  };

  // ── Send ──────────────────────────────────────────────────────
  const send = useCallback(async (text: string, type?: AdminSessionType) => {
    const trimmed    = text.trim();
    const activeType = type ?? sessionType;
    if ((!trimmed && attachments.length === 0) || isSending) return;

    setInput('');

    // File upload — use upload endpoint
    if (attachments.length > 0) {
      const file    = attachments[0].file;  // send first file
      const message = trimmed || `Analyze the uploaded file: ${attachments[0].name}`;
      setAttachments([]);
      await adminUploadFile({ message, file, sessionId: activeSession?.id });
      return;
    }

    // Auto-generate report
    if (activeType === 'report' && !trimmed) {
      await adminGenerateReport(activeSession?.id);
      return;
    }

    await adminSend({
      message:     trimmed,
      sessionId:   activeSession?.id,
      sessionType: activeType,
    });
  }, [attachments, isSending, sessionType, activeSession, adminSend, adminUploadFile, adminGenerateReport]);

  // ── New chat ──────────────────────────────────────────────────
  const startNewChat = async () => {
    await createSession('', sessionType);
    setInput('');
    setAttachments([]);
  };

  const handleLoadSession = async (id: number) => {
    await loadSession(id);
    setInput('');
    setAttachments([]);
  };

  const handleDeleteSession = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    try { await deleteSession(id); toast.success('Chat deleted'); }
    catch { toast.error('Could not delete chat'); }
  };

  const copyMsg = (id: number, content: string) => {
    navigator.clipboard.writeText(content).catch(() => {});
    setCopiedId(String(id));
    setTimeout(() => setCopiedId(null), 1800);
  };

  // Welcome message when no active session
  const welcomeContent = `**Welcome to Admin AI Assistant!**

I can help you analyze and understand your platform data:

- Student performance & weak topics
- Platform activity & content usage
- Quiz results & assessment trends
- Low-performing student identification
- Monthly admin reports
- Upload files (CSV, JSON, Excel) for custom analysis

Choose a session type above or click a suggestion to get started.`;

  return (
    <div className="flex h-screen max-h-screen overflow-hidden">

      {/* ── History Sidebar ── */}
      <AnimatePresence initial={false}>
        {historyOpen && (
          <motion.aside
            key="history"
            initial={{ width: 0, opacity: 0 }}
            animate={{ width: 256, opacity: 1 }}
            exit={{ width: 0, opacity: 0 }}
            transition={{ duration: 0.22, ease: 'easeInOut' }}
            className="flex-shrink-0 flex flex-col bg-white dark:bg-slate-900/60 border-r border-slate-200 dark:border-slate-800/50 overflow-hidden"
          >
            <div className="p-4 border-b border-slate-200 dark:border-slate-800/50 flex-shrink-0">
              <div className="flex items-center justify-between mb-3">
                <span className="text-slate-700 dark:text-slate-300 font-semibold text-sm">Chat History</span>
                {sessions.length > 0 && (
                  <span className="text-xs text-slate-400">{sessions.length} chats</span>
                )}
              </div>
              <motion.button
                whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
                onClick={startNewChat}
                className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-gradient-to-r from-purple-500 to-pink-500 text-white text-sm shadow-md"
              >
                <Plus className="w-4 h-4" /> New Chat
              </motion.button>
            </div>

            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {isLoadingSessions ? (
                <div className="flex items-center justify-center py-10 gap-2 text-slate-400">
                  <Loader2 className="w-5 h-5 animate-spin" />
                </div>
              ) : sessions.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-32 gap-2 text-slate-400 dark:text-slate-500">
                  <MessageSquare className="w-8 h-8 opacity-40" />
                  <p className="text-xs text-center">No history yet.<br />Start a conversation!</p>
                </div>
              ) : (
                sessions.map(s => (
                  <motion.button
                    key={s.id}
                    whileHover={{ x: 2 }} whileTap={{ scale: 0.98 }}
                    onClick={() => handleLoadSession(s.id)}
                    className={`w-full text-left px-3 py-2.5 rounded-xl transition-all group flex items-start gap-2 ${
                      activeSession?.id === s.id
                        ? 'bg-purple-50 dark:bg-purple-500/20 border border-purple-200 dark:border-purple-500/30'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50 border border-transparent'
                    }`}
                  >
                    <MessageSquare className={`w-3.5 h-3.5 flex-shrink-0 mt-0.5 ${activeSession?.id === s.id ? 'text-purple-500' : 'text-slate-400'}`} />
                    <div className="flex-1 min-w-0">
                      {/* Session type badge */}
                      <span className="text-[10px] text-slate-400 capitalize">{s.session_type.replace('_', ' ')}</span>
                      <p className={`text-xs font-medium truncate ${activeSession?.id === s.id ? 'text-purple-700 dark:text-purple-300' : 'text-slate-700 dark:text-slate-300'}`}>
                        {s.title || 'New conversation'}
                      </p>
                      <div className="flex items-center gap-1 text-xs text-slate-400 mt-0.5">
                        <Clock className="w-2.5 h-2.5" />
                        {fmtDate(s.updated_at)}
                        {s.message_count > 0 && <><span>·</span><span>{s.message_count}</span></>}
                      </div>
                    </div>
                    <motion.button
                      whileTap={{ scale: 0.88 }}
                      onClick={e => handleDeleteSession(s.id, e)}
                      className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-red-400 transition-all flex-shrink-0 p-0.5 rounded"
                    >
                      <X className="w-3 h-3" />
                    </motion.button>
                  </motion.button>
                ))
              )}
            </div>
          </motion.aside>
        )}
      </AnimatePresence>

      {/* ── Main Chat Area ── */}
      <div className="flex-1 flex flex-col min-w-0 p-5 gap-4 overflow-hidden">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }}
          className="flex items-center justify-between flex-shrink-0"
        >
          <div className="flex items-center gap-3">
            <motion.button
              whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.94 }}
              onClick={() => setHistoryOpen(o => !o)}
              className="w-8 h-8 rounded-xl flex items-center justify-center text-slate-500 dark:text-slate-400 bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 shadow-sm transition-all"
            >
              {historyOpen ? <ChevronLeft className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
            </motion.button>
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-lg shadow-purple-500/20">
              <Bot className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-slate-900 dark:text-slate-100 font-bold">Admin AI Assistant</h1>
              <p className="text-slate-500 dark:text-slate-400 text-xs flex items-center gap-1.5">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse inline-block" />
                Online · Powered by Gemini AI
              </p>
            </div>
          </div>
          <motion.button
            whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}
            onClick={startNewChat}
            className="flex items-center gap-2 px-4 py-2 rounded-xl text-sm text-slate-600 dark:text-slate-400 bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 transition-all shadow-sm"
          >
            <RotateCcw className="w-3.5 h-3.5" /> New Chat
          </motion.button>
        </motion.div>

        {/* Session type selector */}
        <div className="flex gap-2 overflow-x-auto flex-shrink-0 pb-0.5">
          {SESSION_TYPES.map(t => (
            <motion.button
              key={t.key}
              whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
              onClick={() => setSessionType(t.key)}
              className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium whitespace-nowrap transition-all border flex-shrink-0 ${
                sessionType === t.key
                  ? 'bg-white dark:bg-slate-800 border-purple-300 dark:border-purple-500/40 text-purple-700 dark:text-purple-400 shadow-sm'
                  : 'bg-white dark:bg-slate-800/50 border-slate-200 dark:border-slate-700/50 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-600'
              }`}
            >
              <t.icon className={`w-3.5 h-3.5 ${sessionType === t.key ? t.color : ''}`} />
              {t.label}
            </motion.button>
          ))}
        </div>

        {/* Suggestion chips */}
        <motion.div
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.07 }}
          className="flex gap-2 overflow-x-auto flex-shrink-0 pb-0.5"
          style={{ scrollbarWidth: 'none' }}
        >
          {SUGGESTIONS.map(s => (
            <motion.button
              key={s.label}
              whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}
              onClick={() => { setSessionType(s.type); send(s.prompt, s.type); }}
              disabled={isSending}
              className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 hover:border-purple-300 dark:hover:border-purple-500/40 text-slate-600 dark:text-slate-300 hover:text-purple-700 dark:hover:text-purple-400 text-sm whitespace-nowrap transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed flex-shrink-0"
            >
              <s.icon className="w-3.5 h-3.5 flex-shrink-0" />
              {s.label}
            </motion.button>
          ))}

          {/* Quick report button */}
          <motion.button
            whileHover={{ y: -2 }} whileTap={{ scale: 0.97 }}
            onClick={() => { setSessionType('report'); adminGenerateReport(activeSession?.id); }}
            disabled={isSending}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-blue-50 dark:bg-blue-500/10 border border-blue-200 dark:border-blue-500/30 text-blue-700 dark:text-blue-400 text-sm whitespace-nowrap transition-all shadow-sm disabled:opacity-50 flex-shrink-0"
          >
            <Brain className="w-3.5 h-3.5 flex-shrink-0" />
            Auto-Generate Report
          </motion.button>
        </motion.div>

        {/* Chat Window */}
        <motion.div
          initial={{ opacity: 0 }} animate={{ opacity: 1 }}
          transition={{ delay: 0.1 }}
          className="flex-1 min-h-0 overflow-y-auto bg-white dark:bg-slate-800/50 backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-2xl p-4 space-y-4 shadow-sm"
        >
          {isLoadingMessages ? (
            <div className="flex items-center justify-center py-16 gap-3 text-slate-400">
              <Loader2 className="w-6 h-6 animate-spin text-purple-500" />
              <span className="text-sm">Loading conversation…</span>
            </div>
          ) : displayMessages.length === 0 ? (
            /* Welcome card */
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex gap-3">
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center flex-shrink-0 shadow-sm">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700/50 rounded-2xl rounded-tl-sm px-4 py-3 max-w-[82%]">
                <MessageContent content={welcomeContent} />
              </div>
            </motion.div>
          ) : (
            <AnimatePresence initial={false}>
              {displayMessages.map(msg => (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}
                >
                  <div className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 shadow-sm ${
                    msg.role === 'assistant'
                      ? 'bg-gradient-to-br from-purple-500 to-pink-500'
                      : 'bg-gradient-to-br from-slate-500 to-slate-600'
                  }`}>
                    {msg.role === 'assistant' ? <Bot className="w-4 h-4 text-white" /> : <User className="w-4 h-4 text-white" />}
                  </div>

                  <div className={`group max-w-[82%] flex flex-col gap-1.5 ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                    <div className={`rounded-2xl px-4 py-3 ${
                      msg.role === 'user'
                        ? 'bg-gradient-to-br from-purple-500 to-pink-500 rounded-tr-sm'
                        : 'bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700/50 rounded-tl-sm'
                    }`}>
                      {msg.role === 'user'
                        ? <p className="text-sm text-white leading-relaxed">{msg.content}</p>
                        : <MessageContent content={msg.content} />
                      }
                    </div>

                    <div className={`flex items-center gap-2 px-1 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                      <span className="text-xs text-slate-400 dark:text-slate-500 flex items-center gap-1">
                        <Clock className="w-2.5 h-2.5" />
                        {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                      {msg.role === 'assistant' && (
                        <motion.button
                          whileTap={{ scale: 0.88 }}
                          onClick={() => copyMsg(msg.id, msg.content)}
                          className="opacity-0 group-hover:opacity-100 transition-opacity text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                        >
                          {copiedId === String(msg.id)
                            ? <Check className="w-3.5 h-3.5 text-emerald-400" />
                            : <Copy className="w-3.5 h-3.5" />
                          }
                        </motion.button>
                      )}
                    </div>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          )}

          {isSending && (
            <motion.div
              initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
              className="flex gap-3"
            >
              <div className="w-8 h-8 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center flex-shrink-0 shadow-sm">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div className="bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-700/50 rounded-2xl rounded-tl-sm px-4 py-3.5 flex items-center gap-1.5">
                {[0, 1, 2].map(i => (
                  <motion.span key={i}
                    className="w-2 h-2 rounded-full bg-slate-400 dark:bg-slate-500"
                    animate={{ y: [0, -5, 0] }}
                    transition={{ duration: 0.55, repeat: Infinity, delay: i * 0.14 }}
                  />
                ))}
              </div>
            </motion.div>
          )}
          <div ref={bottomRef} />
        </motion.div>

        {/* Input Area */}
        <motion.div
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.14 }}
          className="flex-shrink-0 bg-white dark:bg-slate-800/50 backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-2xl shadow-sm overflow-hidden"
        >
          {/* File attachment previews */}
          <AnimatePresence>
            {attachments.length > 0 && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: 'auto', opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                className="flex flex-wrap gap-2 px-4 pt-3 pb-1"
              >
                {attachments.map(a => (
                  <motion.div
                    key={a.id}
                    initial={{ scale: 0.8, opacity: 0 }} animate={{ scale: 1, opacity: 1 }}
                    exit={{ scale: 0.8, opacity: 0 }}
                    className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-purple-50 dark:bg-purple-500/10 border border-purple-200 dark:border-purple-500/30 text-xs text-purple-700 dark:text-purple-300 max-w-[180px]"
                  >
                    {a.preview
                      ? <img src={a.preview} alt={a.name} className="w-6 h-6 object-cover rounded flex-shrink-0" />
                      : <span className="flex-shrink-0">{fileIcon(a.type)}</span>
                    }
                    <span className="truncate flex-1">{a.name}</span>
                    <button
                      onClick={() => setAttachments(prev => prev.filter(x => x.id !== a.id))}
                      className="flex-shrink-0 hover:text-red-500 transition-colors"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </motion.div>
                ))}
              </motion.div>
            )}
          </AnimatePresence>

          <div className="flex items-end gap-2 p-3">
            {/* File upload button */}
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept={ACCEPTED}
              className="hidden"
              onChange={e => handleFiles(e.target.files)}
            />
            <motion.button
              whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }}
              onClick={() => fileInputRef.current?.click()}
              title="Attach files (CSV, JSON, PDF, images)"
              className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0 text-slate-500 dark:text-slate-400 hover:text-purple-600 dark:hover:text-purple-400 bg-slate-100 dark:bg-slate-700/50 hover:bg-purple-50 dark:hover:bg-purple-500/10 border border-slate-200 dark:border-slate-600/40 hover:border-purple-300 dark:hover:border-purple-500/40 transition-all self-end"
            >
              <Paperclip className="w-4 h-4" />
            </motion.button>

            <textarea
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(input); } }}
              placeholder="Ask about student performance, quiz results, platform activity… or attach a file"
              rows={1}
              disabled={isSending}
              className="flex-1 resize-none bg-transparent text-slate-700 dark:text-slate-200 placeholder-slate-400 dark:placeholder-slate-500 text-sm focus:outline-none py-1.5 max-h-28 overflow-y-auto"
            />

            <motion.button
              whileHover={{ scale: 1.06 }} whileTap={{ scale: 0.94 }}
              onClick={() => send(input)}
              disabled={(!input.trim() && attachments.length === 0) || isSending}
              className="w-10 h-10 rounded-xl bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center flex-shrink-0 shadow-md shadow-purple-500/20 disabled:opacity-40 disabled:cursor-not-allowed transition-all self-end"
            >
              {isSending
                ? <Loader2 className="w-4 h-4 text-white animate-spin" />
                : <Send className="w-4 h-4 text-white" />
              }
            </motion.button>
          </div>

          <p className="text-xs text-slate-400 dark:text-slate-500 px-4 pb-2.5">
            Supports CSV, JSON, Excel, PDF, images · Max {MAX_FILE_MB} MB · Enter to send, Shift+Enter for new line
          </p>
        </motion.div>
      </div>
    </div>
  );
}