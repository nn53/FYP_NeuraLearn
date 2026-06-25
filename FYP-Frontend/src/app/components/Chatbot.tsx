// src/app/components/Chatbot.tsx
import { useState, useRef, useEffect } from "react";
import ReactMarkdown from "react-markdown";
import { motion, AnimatePresence } from "motion/react";
import {
  Send,
  Bot,
  User,
  Sparkles,
  History,
  Plus,
  Trash2,
  Clock,
  Loader2,
  XCircle,
  MessageSquare,
  RotateCcw,
  FileText,
  BookOpen,
  HelpCircle,
  Layers,
  ChevronRight,
  Zap,
  Search,
  ChevronDown,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
} from "lucide-react";
import { toast } from "sonner";
import { useChatbotStore } from "../../store/chatbotStore";
import { logActivity } from "../hooks/useStudySession";
import api from "../../lib/axios";
import type { StudentSessionType } from "../../types/chatbot";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

interface IndexedPDF {
  id: number;
  title: string;
  is_indexed: boolean;
  file_url: string;
}

// ─────────────────────────────────────────────────────────────────────────────
// Markdown typography — injected once as a style tag
// ─────────────────────────────────────────────────────────────────────────────

const MARKDOWN_STYLES = `
  .cb-prose { font-size: 0.875rem; line-height: 1.7; color: #cbd5e1; }
  .cb-prose p  { margin: 0 0 0.65em; }
  .cb-prose p:last-child { margin-bottom: 0; }
  .cb-prose strong { color: #f1f5f9; font-weight: 600; }
  .cb-prose em { color: #94a3b8; font-style: italic; }
  .cb-prose h1,.cb-prose h2,.cb-prose h3 {
    color: #f1f5f9; font-weight: 700; margin: 1em 0 0.4em; line-height: 1.3;
    letter-spacing: -0.01em;
  }
  .cb-prose h1 { font-size: 1.1rem; }
  .cb-prose h2 { font-size: 0.975rem; }
  .cb-prose h3 { font-size: 0.875rem; color: #7dd3fc; }
  .cb-prose ul { list-style: disc; padding-left: 1.4em; margin: 0.4em 0 0.65em; }
  .cb-prose ol { list-style: decimal; padding-left: 1.4em; margin: 0.4em 0 0.65em; }
  .cb-prose li { margin-bottom: 0.2em; }
  .cb-prose li::marker { color: #38bdf8; }
  .cb-prose code {
    font-family: 'Fira Code', 'Cascadia Code', ui-monospace, monospace;
    font-size: 0.775rem;
    background: rgba(56,189,248,0.08);
    border: 1px solid rgba(56,189,248,0.18);
    border-radius: 4px; padding: 1px 5px; color: #7dd3fc;
  }
  .cb-prose pre {
    background: #0f172a; border: 1px solid #1e293b;
    border-radius: 10px; padding: 14px 16px; overflow-x: auto; margin: 0.65em 0;
  }
  .cb-prose pre code {
    background: none; border: none; padding: 0;
    font-size: 0.775rem; color: #93c5fd; line-height: 1.65;
  }
  .cb-prose blockquote {
    border-left: 3px solid #38bdf8; padding: 4px 14px; margin: 0.65em 0;
    background: rgba(56,189,248,0.05); border-radius: 0 8px 8px 0;
    color: #94a3b8; font-style: italic;
  }
  .cb-prose hr { border-color: #1e293b; margin: 1em 0; }
  .cb-prose a { color: #38bdf8; text-decoration: underline; text-underline-offset: 2px; }
  .cb-prose table { width: 100%; border-collapse: collapse; font-size: 0.775rem; margin: 0.65em 0; }
  .cb-prose th {
    background: #1e293b; color: #e2e8f0; font-weight: 600;
    padding: 7px 12px; text-align: left; border-bottom: 1px solid #334155;
  }
  .cb-prose td { padding: 6px 12px; border-bottom: 1px solid #1e293b; color: #cbd5e1; }
  .cb-prose tr:last-child td { border-bottom: none; }
`;

// ─────────────────────────────────────────────────────────────────────────────
// Session type config
// ─────────────────────────────────────────────────────────────────────────────

const SESSION_TYPES: {
  key: StudentSessionType;
  label: string;
  icon: React.ElementType;
  gradient: string;
  description: string;
  placeholder: string;
}[] = [
  {
    key: "general",
    label: "General",
    icon: MessageSquare,
    gradient: "from-cyan-500 to-blue-500",
    description: "Ask anything",
    placeholder: "Ask me anything about your studies…",
  },
  {
    key: "pdf",
    label: "PDF Q&A",
    icon: Search,
    gradient: "from-blue-500 to-violet-500",
    description: "Query your PDFs",
    placeholder: "Ask a question about the selected PDF…",
  },
  {
    key: "summary",
    label: "Summary",
    icon: BookOpen,
    gradient: "from-emerald-500 to-teal-500",
    description: "Summarise topics",
    placeholder: "Enter a topic or paste text to summarize…",
  },
  {
    key: "quiz",
    label: "Quiz",
    icon: HelpCircle,
    gradient: "from-amber-500 to-orange-500",
    description: "Generate MCQs",
    placeholder: "Describe a topic to generate quiz questions…",
  },
  {
    key: "flashcard",
    label: "Flashcards",
    icon: Layers,
    gradient: "from-purple-500 to-pink-500",
    description: "Study flashcards",
    placeholder: "Topic or content for flashcards…",
  },
];

const SUGGESTED_QUESTIONS: Record<StudentSessionType, string[]> = {
  general: [
    "Explain quantum entanglement simply",
    "Help me with calculus derivatives",
    "Key concepts in cellular biology",
    "Create a study plan for finals",
  ],
  pdf: [
    "What is the main argument of this PDF?",
    "Summarise the key points",
    "List all definitions mentioned",
    "What are the conclusions?",
  ],
  summary: [
    "Summarize binary search trees",
    "Overview of the French Revolution",
    "Key points of Newton's laws",
    "Explain machine learning basics",
  ],
  quiz: [
    "5 MCQs on sorting algorithms",
    "10 questions on photosynthesis",
    "Quiz on World War II",
    "8 questions on Python basics",
  ],
  flashcard: [
    "10 flashcards on data structures",
    "Key terms in organic chemistry",
    "Important dates in history",
    "Core concepts of OOP",
  ],
};

const WELCOME_TEXT: Record<StudentSessionType, string> = {
  general:
    "Hello! I'm your AI learning assistant. Ask me anything about your studies — concepts, problems, study tips, anything.",
  pdf: "PDF Q&A mode. Select one of your uploaded PDFs from the dropdown below, then ask any question. I'll search its content automatically using the vector database.",
  summary:
    "Summary mode — give me a topic or paste text and I'll generate a clean, structured summary with key points.",
  quiz: "Quiz Generator — tell me a topic and how many questions, and I'll create a multiple-choice quiz.",
  flashcard:
    "Flashcard Generator — give me a topic and I'll create study flashcard pairs for effective revision.",
};

const WELCOME_MESSAGE = (type: StudentSessionType) => ({
  id: 0,
  role: "assistant" as const,
  content: WELCOME_TEXT[type],
  structured_data: null,
  input_tokens: 0,
  output_tokens: 0,
  created_at: new Date().toISOString(),
  created_by: "ai",
  updated_at: new Date().toISOString(),
  updated_by: "ai",
});

// ─────────────────────────────────────────────────────────────────────────────
// PDF Selector sub-component
// Fetches student's indexed PDFs from /api/materials/ and shows a dropdown
// ─────────────────────────────────────────────────────────────────────────────

interface PDFSelectorProps {
  selectedPdf: IndexedPDF | null;
  onSelect: (pdf: IndexedPDF | null) => void;
}

function PDFSelector({ selectedPdf, onSelect }: PDFSelectorProps) {
  const [pdfs, setPdfs] = useState<IndexedPDF[]>([]);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const dropRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (dropRef.current && !dropRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Fetch student's indexed PDFs once
  useEffect(() => {
    setLoading(true);
    api
      .get<IndexedPDF[]>("/materials/")
      .then((res) => {
        // Only show PDFs that are already indexed in Pinecone
        const indexed = res.data.filter((p) => p.is_indexed);
        setPdfs(indexed);
        if (indexed.length === 0) {
          setError(
            "No indexed PDFs yet. Upload PDFs from the Documents page first.",
          );
        }
      })
      .catch(() => setError("Could not load your PDFs. Try refreshing."))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-slate-500 text-xs py-1">
        <Loader2 className="w-3.5 h-3.5 animate-spin" />
        Loading your PDFs…
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center gap-2">
        <div className="flex items-center gap-2 text-amber-500/80 text-xs">
          <AlertCircle className="w-3.5 h-3.5 flex-shrink-0" />
          {error}
        </div>
        <a
          href="/documents"
          className="ml-auto flex items-center gap-1 text-[11px] text-blue-400 hover:text-blue-300 transition-colors flex-shrink-0"
        >
          Go to Documents <ExternalLink className="w-3 h-3" />
        </a>
      </div>
    );
  }

  return (
    <div ref={dropRef} className="relative">
      {/* Trigger button */}
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-xl border text-xs transition-all text-left ${
          selectedPdf
            ? "bg-blue-500/8 border-blue-500/30 text-slate-200"
            : "bg-slate-800 border-slate-700 hover:border-slate-600 text-slate-400"
        }`}
      >
        <FileText
          className={`w-3.5 h-3.5 flex-shrink-0 ${selectedPdf ? "text-blue-400" : "text-slate-600"}`}
        />
        <span className="flex-1 truncate">
          {selectedPdf ? selectedPdf.title : "Select a PDF to query…"}
        </span>
        {selectedPdf && (
          <span className="flex items-center gap-1 text-[10px] text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-1.5 py-px rounded-full flex-shrink-0">
            <CheckCircle2 className="w-2.5 h-2.5" /> Indexed
          </span>
        )}
        <ChevronDown
          className={`w-3.5 h-3.5 flex-shrink-0 text-slate-500 transition-transform ${open ? "rotate-180" : ""}`}
        />
      </button>

      {/* Dropdown */}
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.15 }}
            className="absolute top-full left-0 right-0 mt-1 bg-slate-800 border border-slate-700 rounded-xl overflow-hidden z-50 shadow-xl shadow-black/40"
          >
            {/* Clear selection option */}
            {selectedPdf && (
              <button
                type="button"
                onClick={() => {
                  onSelect(null);
                  setOpen(false);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-slate-500 hover:bg-slate-700 hover:text-slate-300 transition-colors border-b border-slate-700"
              >
                <XCircle className="w-3.5 h-3.5" />
                Clear selection
              </button>
            )}

            {/* PDF list */}
            <div className="max-h-52 overflow-y-auto">
              {pdfs.map((pdf) => (
                <button
                  key={pdf.id}
                  type="button"
                  onClick={() => {
                    onSelect(pdf);
                    setOpen(false);
                  }}
                  className={`w-full flex items-center gap-2.5 px-3 py-2.5 text-xs transition-colors text-left group ${
                    selectedPdf?.id === pdf.id
                      ? "bg-blue-500/15 text-blue-300"
                      : "text-slate-300 hover:bg-slate-700"
                  }`}
                >
                  <div
                    className={`w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0 ${
                      selectedPdf?.id === pdf.id
                        ? "bg-blue-500/20"
                        : "bg-slate-700 group-hover:bg-slate-600"
                    }`}
                  >
                    <FileText className="w-3 h-3" />
                  </div>
                  <span className="flex-1 truncate font-medium">
                    {pdf.title}
                  </span>
                  {selectedPdf?.id === pdf.id && (
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-400 flex-shrink-0" />
                  )}
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Component
// ─────────────────────────────────────────────────────────────────────────────

export default function Chatbot() {
  const {
    sessions,
    activeSession,
    isLoadingSessions,
    isLoadingMessages,
    isSending,
    error,
    fetchSessions,
    loadSession,
    createSession,
    deleteSession,
    clearSession,
    studentSend,
    clearError,
  } = useChatbotStore();

  const [input, setInput] = useState("");
  const [sessionType, setSessionType] = useState<StudentSessionType>("general");
  const [showHistory, setShowHistory] = useState(false);
  const [selectedPdf, setSelectedPdf] = useState<IndexedPDF | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    fetchSessions();
  }, [fetchSessions]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [activeSession?.messages, isSending]);

  useEffect(() => {
    if (error) {
      toast.error(error);
      clearError();
    }
  }, [error, clearError]);

  // Clear PDF selection when switching away from pdf mode
  useEffect(() => {
    if (sessionType !== "pdf") setSelectedPdf(null);
  }, [sessionType]);

  const displayMessages = activeSession?.messages.length
    ? activeSession.messages
    : [WELCOME_MESSAGE(sessionType)];

  const currentType = SESSION_TYPES.find((t) => t.key === sessionType)!;

  // ── Send ─────────────────────────────────────────────────────────────────

  const handleSend = async () => {
    const text = input.trim();
    if (!text || isSending) return;

    if (sessionType === "pdf" && !selectedPdf) {
      toast.error("Please select a PDF from the dropdown first.");
      return;
    }

    setInput("");
    if (inputRef.current) inputRef.current.style.height = "auto";
    

    const result = await studentSend({
      message: text,
      sessionId: activeSession?.id ?? undefined, // don't pass null — pass undefined
      sessionType,
      pdfId:
        sessionType === "pdf" && selectedPdf ? selectedPdf.id : undefined,
    });

    if (result) {
      logActivity({
        activity_type: "chat_message",
        content_title: "AI Chatbot",
        duration_secs: 0,
      });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleNewChat = async () => {
    const session = await createSession("", sessionType);
    if (session) {
      setShowHistory(false);
      setInput("");
      setSelectedPdf(null);
      inputRef.current?.focus();
    }
  };

  const handleLoadSession = async (id: number) => {
    await loadSession(id);
    setShowHistory(false);
    setInput("");
  };

  const handleDeleteSession = async (id: number, e: React.MouseEvent) => {
    e.stopPropagation();
    try {
      await deleteSession(id);
      toast.success("Chat deleted");
    } catch {
      toast.error("Could not delete chat");
    }
  };

  const handleClearSession = async () => {
    if (!activeSession) return;
    try {
      await clearSession(activeSession.id);
      setSelectedPdf(null);
      toast.success("Messages cleared");
    } catch {
      toast.error("Could not clear messages");
    }
  };

  const handleTypeChange = (type: StudentSessionType) => {
    setSessionType(type);
    setInput("");
  };

  const isPdfReady = sessionType !== "pdf" || !!selectedPdf;

  // ─────────────────────────────────────────────────────────────────────────
  // Render
  // ─────────────────────────────────────────────────────────────────────────

  return (
    <>
      <style>{MARKDOWN_STYLES}</style>

      <div className="h-full flex bg-slate-950 overflow-hidden">
        {/* ── History Sidebar ─────────────────────────────────────────────── */}
        <AnimatePresence>
          {showHistory && (
            <motion.aside
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 280, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              transition={{ type: "spring", stiffness: 380, damping: 34 }}
              className="flex-shrink-0 flex flex-col bg-slate-900 border-r border-slate-800 overflow-hidden"
            >
              <div className="p-4 border-b border-slate-800 flex-shrink-0">
                <div className="flex items-center justify-between mb-4">
                  <span className="text-slate-100 font-semibold text-sm flex items-center gap-2">
                    <History className="w-4 h-4 text-slate-400" /> History
                  </span>
                  <span className="text-[10px] bg-slate-800 text-slate-400 px-2 py-0.5 rounded-full">
                    {sessions.length}
                  </span>
                </div>
                <button
                  onClick={handleNewChat}
                  className="w-full flex items-center justify-center gap-2 px-3 py-2.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 hover:border-slate-600 text-slate-200 rounded-lg text-xs font-medium transition-all"
                >
                  <Plus className="w-3.5 h-3.5" /> New Chat
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-1">
                {isLoadingSessions ? (
                  <div className="flex items-center justify-center py-10 gap-2 text-slate-500">
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span className="text-xs">Loading…</span>
                  </div>
                ) : sessions.length === 0 ? (
                  <div className="text-center py-10">
                    <MessageSquare className="w-8 h-8 mx-auto mb-2 text-slate-700" />
                    <p className="text-slate-600 text-xs">No chats yet</p>
                  </div>
                ) : (
                  sessions.map((session) => {
                    const typeConfig = SESSION_TYPES.find(
                      (t) => t.key === session.session_type,
                    );
                    const Icon = typeConfig?.icon ?? MessageSquare;
                    return (
                      <motion.div
                        key={session.id}
                        whileHover={{ x: 2 }}
                        onClick={() => handleLoadSession(session.id)}
                        className={`group flex items-start gap-2.5 p-2.5 rounded-lg cursor-pointer transition-all ${
                          activeSession?.id === session.id
                            ? "bg-slate-800 border border-slate-700"
                            : "hover:bg-slate-800/60 border border-transparent"
                        }`}
                      >
                        <div
                          className={`w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0 bg-gradient-to-br ${typeConfig?.gradient ?? "from-slate-600 to-slate-700"}`}
                        >
                          <Icon className="w-3 h-3 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-slate-300 text-xs font-medium truncate leading-tight">
                            {session.title || "New conversation"}
                          </p>
                          <p className="text-slate-600 text-[10px] mt-0.5 flex items-center gap-1">
                            <Clock className="w-2.5 h-2.5" />
                            {new Date(session.updated_at).toLocaleDateString(
                              "en-US",
                              { month: "short", day: "numeric" },
                            )}
                            {session.message_count > 0 && (
                              <> · {session.message_count} msgs</>
                            )}
                          </p>
                        </div>
                        <button
                          onClick={(e) => handleDeleteSession(session.id, e)}
                          className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-red-500/20 text-slate-600 hover:text-red-400 transition-all flex-shrink-0"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </motion.div>
                    );
                  })
                )}
              </div>
            </motion.aside>
          )}
        </AnimatePresence>

        {/* ── Main Area ─────────────────────────────────────────────────────── */}
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          {/* Top bar */}
          <div className="flex-shrink-0 flex items-center justify-between px-5 py-3 border-b border-slate-800 bg-slate-900/80 backdrop-blur-sm">
            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowHistory(!showHistory)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                  showHistory
                    ? "bg-slate-700 border-slate-600 text-slate-200"
                    : "bg-transparent border-slate-800 text-slate-500 hover:text-slate-300 hover:border-slate-700"
                }`}
              >
                <History className="w-3.5 h-3.5" />
                History
                {sessions.length > 0 && (
                  <span className="bg-slate-600 text-slate-300 text-[10px] rounded-full px-1.5 py-px">
                    {sessions.length}
                  </span>
                )}
              </button>

              {activeSession?.title && (
                <span className="text-slate-600 text-xs flex items-center gap-1">
                  <ChevronRight className="w-3 h-3" />
                  <span className="text-slate-400 truncate max-w-[200px]">
                    {activeSession.title}
                  </span>
                </span>
              )}
            </div>

            <div className="flex items-center gap-2">
              {activeSession && activeSession.messages.length > 0 && (
                <button
                  onClick={handleClearSession}
                  className="flex items-center gap-1.5 px-3 py-1.5 text-xs text-slate-500 hover:text-red-400 border border-transparent hover:border-red-500/20 hover:bg-red-500/5 rounded-lg transition-all"
                >
                  <RotateCcw className="w-3.5 h-3.5" /> Clear
                </button>
              )}
              <button
                onClick={handleNewChat}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-gradient-to-r from-cyan-500 to-blue-500 rounded-lg hover:opacity-90 transition-opacity"
              >
                <Plus className="w-3.5 h-3.5" /> New Chat
              </button>
            </div>
          </div>

          {/* Session type tabs */}
          <div className="flex-shrink-0 flex items-center gap-1.5 px-5 py-2.5 border-b border-slate-800 bg-slate-900/40 overflow-x-auto">
            {SESSION_TYPES.map((t) => {
              const active = sessionType === t.key;
              return (
                <button
                  key={t.key}
                  onClick={() => handleTypeChange(t.key)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-all flex-shrink-0 ${
                    active
                      ? "text-white shadow-sm"
                      : "text-slate-500 hover:text-slate-300 bg-transparent"
                  }`}
                >
                  {active ? (
                    <span
                      className={`flex items-center gap-2 bg-gradient-to-r ${t.gradient} bg-clip-text`}
                      style={{
                        WebkitBackgroundClip: "text",
                        WebkitTextFillColor: "transparent",
                      }}
                    >
                      <t.icon
                        className="w-3.5 h-3.5"
                        style={{
                          color: "currentColor",
                          WebkitTextFillColor: "unset",
                        }}
                      />
                    </span>
                  ) : (
                    <t.icon className="w-3.5 h-3.5" />
                  )}
                  <span
                    className={
                      active
                        ? `bg-gradient-to-r ${t.gradient} bg-clip-text text-transparent`
                        : ""
                    }
                  >
                    {t.label}
                  </span>
                  {active && (
                    <span className="text-[9px] px-1.5 py-px rounded-full bg-white/10 text-white/70">
                      {t.description}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {/* ── PDF Selector panel (only in PDF mode) ───────────────────────── */}
          <AnimatePresence>
            {sessionType === "pdf" && (
              <motion.div
                initial={{ height: 0, opacity: 0 }}
                animate={{ height: "auto", opacity: 1 }}
                exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="flex-shrink-0 overflow-hidden border-b border-slate-800 bg-slate-900/30"
              >
                <div className="px-5 py-3 space-y-2">
                  {/* Label row */}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 rounded-md bg-gradient-to-br from-blue-500 to-violet-500 flex items-center justify-center">
                        <Search className="w-3 h-3 text-white" />
                      </div>
                      <span className="text-slate-300 text-xs font-semibold">
                        Select PDF to query
                      </span>
                    </div>
                    {selectedPdf && (
                      <span className="text-[10px] text-slate-500">
                        AI will search this PDF via vector database
                      </span>
                    )}
                  </div>

                  {/* Dropdown */}
                  <PDFSelector
                    selectedPdf={selectedPdf}
                    onSelect={setSelectedPdf}
                  />

                  {/* Hint when nothing selected */}
                  {!selectedPdf && (
                    <p className="flex items-center gap-1.5 text-[11px] text-slate-600">
                      <AlertCircle className="w-3 h-3 flex-shrink-0 text-amber-500/60" />
                      Upload PDFs from the{" "}
                      <a
                        href="/documents"
                        className="text-blue-400 hover:underline"
                      >
                        Documents page
                      </a>{" "}
                      — they'll appear here once indexed
                    </p>
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* ── Messages ────────────────────────────────────────────────────── */}
          <div className="flex-1 overflow-y-auto px-5 py-6 space-y-6">
            {isLoadingMessages && (
              <div className="flex items-center justify-center py-20 gap-3 text-slate-500">
                <Loader2 className="w-5 h-5 animate-spin text-cyan-500" />
                <span className="text-sm">Loading conversation…</span>
              </div>
            )}

            {!isLoadingMessages && (
              <AnimatePresence initial={false}>
                {displayMessages.map((message) => (
                  <motion.div
                    key={message.id === 0 ? "welcome" : message.id}
                    initial={{ opacity: 0, y: 14 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.22 }}
                    className={`flex gap-3 ${message.role === "user" ? "flex-row-reverse" : "flex-row"}`}
                  >
                    {/* Avatar */}
                    <div
                      className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 mt-0.5 ${
                        message.role === "assistant"
                          ? `bg-gradient-to-br ${currentType.gradient}`
                          : "bg-slate-700"
                      }`}
                    >
                      {message.role === "assistant" ? (
                        <Bot className="w-4 h-4 text-white" />
                      ) : (
                        <User className="w-4 h-4 text-slate-300" />
                      )}
                    </div>

                    {/* Bubble */}
                    <div
                      className={`flex flex-col gap-1 max-w-[75%] ${message.role === "user" ? "items-end" : "items-start"}`}
                    >
                      <div
                        className={`px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                          message.role === "assistant"
                            ? "bg-slate-800/80 border border-slate-700/40 text-slate-200 rounded-tl-sm"
                            : "bg-gradient-to-br from-cyan-500 to-blue-600 text-white rounded-tr-sm shadow-md shadow-cyan-500/10"
                        }`}
                      >
                        {message.role === "assistant" ? (
                          <div className="cb-prose">
                            <ReactMarkdown>{message.content}</ReactMarkdown>
                          </div>
                        ) : (
                          message.content.split("\n").map((line, i, arr) => (
                            <span key={i}>
                              {line}
                              {i < arr.length - 1 && <br />}
                            </span>
                          ))
                        )}
                      </div>
                      {message.id !== 0 && (
                        <span className="text-[10px] text-slate-600 px-1">
                          {new Date(message.created_at).toLocaleTimeString(
                            "en-US",
                            { hour: "2-digit", minute: "2-digit" },
                          )}
                        </span>
                      )}
                    </div>
                  </motion.div>
                ))}
              </AnimatePresence>
            )}

            {/* Thinking indicator */}
            {isSending && (
              <motion.div
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex gap-3"
              >
                <div
                  className={`w-8 h-8 rounded-xl flex items-center justify-center flex-shrink-0 bg-gradient-to-br ${currentType.gradient}`}
                >
                  <Bot className="w-4 h-4 text-white" />
                </div>
                <div className="px-4 py-3 bg-slate-800/80 border border-slate-700/40 rounded-2xl rounded-tl-sm flex gap-1.5 items-center">
                  {[0, 0.15, 0.3].map((delay, i) => (
                    <motion.div
                      key={i}
                      animate={{ scale: [1, 1.4, 1], opacity: [0.4, 1, 0.4] }}
                      transition={{ repeat: Infinity, duration: 0.8, delay }}
                      className="w-1.5 h-1.5 rounded-full bg-slate-400"
                    />
                  ))}
                </div>
              </motion.div>
            )}

            {/* Suggestions */}
            {!isLoadingMessages &&
              displayMessages.length === 1 &&
              !isSending && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                  className="pt-2"
                >
                  <div className="flex items-center gap-2 mb-3">
                    <Sparkles className="w-3.5 h-3.5 text-slate-500" />
                    <span className="text-slate-600 text-xs">Try asking</span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {SUGGESTED_QUESTIONS[sessionType].map((q, i) => (
                      <motion.button
                        key={i}
                        whileHover={{ scale: 1.01, x: 2 }}
                        whileTap={{ scale: 0.98 }}
                        onClick={() => {
                          setInput(q);
                          inputRef.current?.focus();
                        }}
                        className="text-left flex items-center gap-2.5 px-3.5 py-2.5 bg-slate-900 hover:bg-slate-800 border border-slate-800 hover:border-slate-700 rounded-xl text-slate-400 hover:text-slate-200 text-xs transition-all group"
                      >
                        <Zap className="w-3 h-3 text-slate-700 group-hover:text-cyan-500 transition-colors flex-shrink-0" />
                        {q}
                      </motion.button>
                    ))}
                  </div>
                </motion.div>
              )}

            <div ref={messagesEndRef} />
          </div>

          {/* ── Input bar ────────────────────────────────────────────────────── */}
          <div className="flex-shrink-0 px-5 pb-5 pt-3 border-t border-slate-800 bg-slate-900/60 backdrop-blur-sm">
            <div className="flex gap-3 items-end">
              <div className="flex-1 relative">
                <textarea
                  ref={inputRef}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={
                    sessionType === "pdf" && !selectedPdf
                      ? "Select a PDF above first…"
                      : currentType.placeholder
                  }
                  disabled={isSending || isLoadingMessages || !isPdfReady}
                  rows={1}
                  className="w-full bg-slate-800 border border-slate-700 hover:border-slate-600 focus:border-slate-500 rounded-xl px-4 py-3 pr-10 text-slate-100 placeholder-slate-600 focus:outline-none transition-colors disabled:opacity-50 disabled:cursor-not-allowed text-sm resize-none leading-relaxed"
                  style={{ minHeight: "46px", maxHeight: "120px" }}
                  onInput={(e) => {
                    const el = e.currentTarget;
                    el.style.height = "auto";
                    el.style.height = Math.min(el.scrollHeight, 120) + "px";
                  }}
                />
                {input.length > 0 && (
                  <button
                    onClick={() => setInput("")}
                    className="absolute right-3 top-3 text-slate-600 hover:text-slate-400 transition-colors"
                  >
                    <XCircle className="w-4 h-4" />
                  </button>
                )}
              </div>

              <motion.button
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
                onClick={handleSend}
                disabled={
                  !input.trim() || isSending || isLoadingMessages || !isPdfReady
                }
                className={`flex-shrink-0 w-11 h-11 rounded-xl flex items-center justify-center text-white transition-all shadow-md disabled:opacity-40 disabled:cursor-not-allowed bg-gradient-to-br ${currentType.gradient}`}
              >
                {isSending ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-4 h-4" />
                )}
              </motion.button>
            </div>

            {input.length > 200 && (
              <p
                className={`text-[10px] mt-1.5 text-right ${input.length > 3800 ? "text-red-400" : "text-slate-600"}`}
              >
                {input.length} / 4000
              </p>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
