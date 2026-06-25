// src/app/components/ui/PDFUpload.tsx
//
// FIX: Cloudinary blocks <iframe> embedding via X-Frame-Options: DENY.
//      Solution: fetch the PDF through our own Django proxy endpoint
//      (/api/materials/<pk>/proxy/) and render it with PDF.js canvas.
//      New-tab still works by opening the Cloudinary URL directly.

import {
  useState, useEffect, useRef,
  useCallback, FormEvent,
} from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  Upload, File, X, CheckCircle, Loader, FileText,
  Bot, ExternalLink, Eye, Trash2, Send, AlertCircle, Lock,
  ChevronLeft, ChevronRight, ZoomIn, ZoomOut, Download,
} from "lucide-react";
import { toast }            from "sonner";
import { useMaterialStore } from "../../store/materialStore";
import { useAuthStore }     from "../../store/authStore";
import { logActivity }      from "../hooks/useStudySession";
import api                  from "../../lib/axios";
import type { Material }    from "../../store/materialStore";

// ─────────────────────────────────────────────────────────────────────────────
// Types
// ─────────────────────────────────────────────────────────────────────────────

interface QueueFile {
  id:      number;
  name:    string;
  size:    string;
  status:  "pending" | "uploading" | "completed" | "error";
  rawFile: File;
}

interface ChatMessage {
  role:      "user" | "assistant";
  content:   string;
  timestamp: string;
}

interface PDFMeta extends Material {
  is_indexed?:        boolean;
  chunk_count?:       number;
  original_filename?: string;   // e.g. 'calculus_notes.pdf'
}

// ─────────────────────────────────────────────────────────────────────────────
// IndexBadge
// ─────────────────────────────────────────────────────────────────────────────

function IndexBadge({ indexed }: { indexed?: boolean }) {
  if (indexed === undefined) return null;
  return indexed ? (
    <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> AI Ready
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-400 border border-amber-500/30">
      <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" /> Indexing…
    </span>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// PDF Canvas Viewer
// Fetches via /api/materials/<pk>/proxy/ so Cloudinary headers don't block us.
// Renders with PDF.js loaded from CDN — no npm package needed.
// ─────────────────────────────────────────────────────────────────────────────

interface PDFCanvasViewerProps {
  materialId:        number;
  cloudinaryUrl:     string;   // used only for new tab / download
  originalFilename?: string;   // the name the user uploaded
  title:             string;
  onClose:           () => void;
}

function PDFCanvasViewer({
  materialId, cloudinaryUrl, originalFilename, title, onClose,
}: PDFCanvasViewerProps) {
  const canvasRef   = useRef<HTMLCanvasElement>(null);
  const pdfRef      = useRef<any>(null);           // pdfjsLib.PDFDocumentProxy
  const renderTask  = useRef<any>(null);

  const [page,      setPage]     = useState(1);
  const [numPages,  setNumPages] = useState(0);
  const [scale,     setScale]    = useState(1.2);
  const [loading,   setLoading]  = useState(true);
  const [error,     setError]    = useState<string | null>(null);

  // ── Load PDF.js from CDN once ─────────────────────────────────────────────
  const getPdfjsLib = useCallback((): Promise<any> => {
    return new Promise((resolve, reject) => {
      if ((window as any).pdfjsLib) {
        resolve((window as any).pdfjsLib);
        return;
      }
      const script = document.createElement("script");
      script.src = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.min.mjs";
      script.type = "module";
      script.onload = () => {
        const lib = (window as any).pdfjsLib;
        if (lib) {
          lib.GlobalWorkerOptions.workerSrc =
            "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/4.4.168/pdf.worker.min.mjs";
          resolve(lib);
        } else {
          reject(new Error("pdfjsLib not found after script load"));
        }
      };
      script.onerror = () => reject(new Error("Failed to load PDF.js"));
      document.head.appendChild(script);
    });
  }, []);

  // ── Fetch PDF bytes via Django proxy → load into PDF.js ──────────────────
  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      setLoading(true);
      setError(null);
      try {
        // 1. Fetch through our proxy — bypasses Cloudinary's X-Frame-Options
        const resp = await api.get(`/materials/${materialId}/proxy/`, {
          responseType: "arraybuffer",
        });

        if (cancelled) return;

        // 2. Load PDF.js
        const pdfjsLib = await getPdfjsLib();
        if (cancelled) return;

        // 3. Parse PDF from bytes
        const pdfDoc = await pdfjsLib.getDocument({ data: resp.data }).promise;
        if (cancelled) return;

        pdfRef.current = pdfDoc;
        setNumPages(pdfDoc.numPages);
        setPage(1);
      } catch (err: any) {
        if (!cancelled) {
          setError(
            err?.response?.status === 404
              ? "File not found."
              : "Could not load PDF. Try opening in a new tab."
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();
    return () => { cancelled = true; };
  }, [materialId, getPdfjsLib]);

  // ── Render page onto canvas ───────────────────────────────────────────────
  useEffect(() => {
    if (!pdfRef.current || !canvasRef.current || loading) return;

    const render = async () => {
      try {
        // Cancel any in-progress render
        if (renderTask.current) {
          renderTask.current.cancel();
          renderTask.current = null;
        }

        const pdfPage = await pdfRef.current.getPage(page);
        const viewport = pdfPage.getViewport({ scale });
        const canvas   = canvasRef.current!;
        const ctx      = canvas.getContext("2d")!;

        canvas.width  = viewport.width;
        canvas.height = viewport.height;

        renderTask.current = pdfPage.render({ canvasContext: ctx, viewport });
        await renderTask.current.promise;
      } catch (err: any) {
        if (err?.name !== "RenderingCancelledException") {
          console.error("PDF render error:", err);
        }
      }
    };

    render();
  }, [page, scale, loading]);

  const prevPage = () => setPage((p) => Math.max(1, p - 1));
  const nextPage = () => setPage((p) => Math.min(numPages, p + 1));
  const zoomIn   = () => setScale((s) => Math.min(3, +(s + 0.2).toFixed(1)));
  const zoomOut  = () => setScale((s) => Math.max(0.5, +(s - 0.2).toFixed(1)));

  return (
    <motion.div
      initial={{ y: "100%" }}
      animate={{ y: 0 }}
      exit={{ y: "100%" }}
      transition={{ type: "spring", damping: 28, stiffness: 280 }}
      className="fixed bottom-0 left-0 right-0 z-40 flex flex-col bg-slate-900 border-t-2 border-cyan-500/40 shadow-2xl"
      style={{ height: "72vh" }}
    >
      {/* Toolbar */}
      <div className="flex items-center justify-between px-4 py-2 border-b border-slate-700/50 bg-slate-800/80 flex-shrink-0 gap-2">
        {/* Title */}
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <FileText className="w-4 h-4 text-cyan-400 flex-shrink-0" />
          <span className="text-cyan-300 text-sm font-medium truncate">{title}</span>
        </div>

        {/* Page navigation */}
        {numPages > 0 && (
          <div className="flex items-center gap-1 flex-shrink-0">
            <button
              onClick={prevPage}
              disabled={page <= 1}
              className="p-1 rounded hover:bg-slate-700 text-slate-400 disabled:opacity-30 transition-colors"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-slate-400 text-xs px-1 tabular-nums">
              {page} / {numPages}
            </span>
            <button
              onClick={nextPage}
              disabled={page >= numPages}
              className="p-1 rounded hover:bg-slate-700 text-slate-400 disabled:opacity-30 transition-colors"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Zoom */}
        <div className="flex items-center gap-1 flex-shrink-0">
          <button onClick={zoomOut} className="p-1 rounded hover:bg-slate-700 text-slate-400 transition-colors">
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-slate-500 text-xs w-10 text-center tabular-nums">
            {Math.round(scale * 100)}%
          </span>
          <button onClick={zoomIn} className="p-1 rounded hover:bg-slate-700 text-slate-400 transition-colors">
            <ZoomIn className="w-4 h-4" />
          </button>
        </div>

        {/* Actions */}
        <div className="flex items-center gap-1.5 flex-shrink-0">
          <a
            href={`https://docs.google.com/viewer?url=${encodeURIComponent(cloudinaryUrl)}&embedded=false`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1 px-2.5 py-1 text-xs text-slate-400 hover:text-slate-200 bg-slate-700/60 hover:bg-slate-700 rounded-lg border border-slate-600/40 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" /> New tab
          </a>
          <a
            href={(() => {
              const fn = encodeURIComponent(originalFilename || `${title}.pdf`);
              return cloudinaryUrl.includes("cloudinary.com")
                ? cloudinaryUrl.replace("/upload/", `/upload/fl_attachment:${fn}/`)
                : cloudinaryUrl;
            })()}
            download={originalFilename || `${title}.pdf`}
            className="flex items-center gap-1 px-2.5 py-1 text-xs text-slate-400 hover:text-slate-200 bg-slate-700/60 hover:bg-slate-700 rounded-lg border border-slate-600/40 transition-colors"
          >
            <Download className="w-3.5 h-3.5" /> Download
          </a>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-700/50 text-slate-500 hover:text-slate-300 transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Canvas area */}
      <div className="flex-1 overflow-auto bg-slate-950 flex items-start justify-center p-4">
        {loading && (
          <div className="flex flex-col items-center justify-center h-full gap-3 text-slate-500">
            <Loader className="w-8 h-8 animate-spin text-cyan-500" />
            <p className="text-sm">Loading PDF…</p>
          </div>
        )}

        {error && !loading && (
          <div className="flex flex-col items-center justify-center h-full gap-3">
            <AlertCircle className="w-8 h-8 text-red-400" />
            <p className="text-slate-400 text-sm text-center max-w-xs">{error}</p>
            <a
              href={cloudinaryUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 px-4 py-2 text-sm text-white bg-gradient-to-r from-cyan-500 to-purple-500 rounded-xl"
            >
              <ExternalLink className="w-4 h-4" /> Open in new tab
            </a>
          </div>
        )}

        {!loading && !error && (
          <canvas
            ref={canvasRef}
            className="shadow-2xl shadow-black/60 rounded"
            style={{ maxWidth: "100%" }}
          />
        )}
      </div>
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// AI Chat Panel
// ─────────────────────────────────────────────────────────────────────────────

function AIChat({ pdf, onClose }: { pdf: PDFMeta; onClose: () => void }) {
  const [messages,  setMessages]  = useState<ChatMessage[]>([]);
  const [question,  setQuestion]  = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const bottomRef  = useRef<HTMLDivElement>(null);
  const storageKey = `pdf_chat_${pdf.id}`;

  useEffect(() => {
    const saved = sessionStorage.getItem(storageKey);
    if (saved) setMessages(JSON.parse(saved));
  }, [storageKey]);

  useEffect(() => {
    sessionStorage.setItem(storageKey, JSON.stringify(messages));
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, storageKey]);

  const send = async (e?: FormEvent) => {
    e?.preventDefault();
    const q = question.trim();
    if (!q || isLoading) return;
    setQuestion("");
    setMessages((p) => [
      ...p,
      { role: "user", content: q, timestamp: new Date().toISOString() },
    ]);
    setIsLoading(true);
    try {
      const { data } = await api.post<{ answer: string }>(
        "/materials/query/",
        { pdf_title: pdf.title, question: q }
      );
      setMessages((p) => [
        ...p,
        { role: "assistant", content: data.answer, timestamp: new Date().toISOString() },
      ]);
    } catch (err: any) {
      const msg = err?.response?.data?.detail || "Query failed. Please try again.";
      setMessages((p) => [
        ...p,
        { role: "assistant", content: `⚠️ ${msg}`, timestamp: new Date().toISOString() },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: 40, scale: 0.96 }}
      animate={{ opacity: 1, x: 0,  scale: 1     }}
      exit={{   opacity: 0, x: 40, scale: 0.96   }}
      transition={{ type: "spring", damping: 24, stiffness: 300 }}
      className="fixed bottom-4 right-4 z-50 w-[360px] max-h-[520px] flex flex-col bg-slate-900 border border-slate-700/60 rounded-2xl shadow-2xl overflow-hidden"
    >
      <div className="flex items-center justify-between px-4 py-3 border-b border-slate-700/50 bg-slate-800/60 flex-shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <Bot className="w-4 h-4 text-cyan-400 flex-shrink-0" />
          <span className="text-slate-200 text-sm font-medium truncate">{pdf.title}</span>
        </div>
        <button onClick={onClose} className="p-1 rounded-lg hover:bg-slate-700/50 text-slate-500 hover:text-slate-300 transition-colors">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4 space-y-3 min-h-0">
        {messages.length === 0 && (
          <div className="text-center py-6">
            <Bot className="w-8 h-8 text-slate-600 mx-auto mb-2" />
            <p className="text-slate-500 text-sm">Ask anything about</p>
            <p className="text-slate-400 text-sm font-medium">&ldquo;{pdf.title}&rdquo;</p>
            <p className="text-slate-600 text-xs mt-2 italic">e.g. &ldquo;Summarise chapter 2&rdquo;</p>
          </div>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div className={`max-w-[85%] px-3 py-2 rounded-2xl text-sm leading-relaxed ${
              m.role === "user"
                ? "bg-gradient-to-br from-cyan-500 to-purple-500 text-white rounded-br-sm"
                : "bg-slate-800 border border-slate-700/50 text-slate-200 rounded-bl-sm"
            }`}>
              {m.content.split("\n").map((line, li, arr) => (
                <span key={li}>{line}{li < arr.length - 1 && <br />}</span>
              ))}
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex justify-start">
            <div className="bg-slate-800 border border-slate-700/50 px-4 py-2.5 rounded-2xl rounded-bl-sm flex gap-1.5 items-center">
              {[0,1,2].map((i) => (
                <span key={i} className="w-1.5 h-1.5 rounded-full bg-slate-500 animate-bounce" style={{ animationDelay: `${i * 0.15}s` }} />
              ))}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={send} className="flex gap-2 p-3 border-t border-slate-700/50 bg-slate-800/40 flex-shrink-0">
        <textarea
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
          rows={1}
          placeholder="Ask a question… (Enter to send)"
          disabled={isLoading}
          className="flex-1 bg-slate-900/70 border border-slate-700/50 rounded-xl px-3 py-2 text-sm text-slate-200 placeholder-slate-600 resize-none focus:outline-none focus:border-cyan-500/50 transition-colors"
        />
        <button
          type="submit"
          disabled={isLoading || !question.trim()}
          className="w-9 h-9 rounded-xl bg-gradient-to-br from-cyan-500 to-purple-500 flex items-center justify-center flex-shrink-0 self-end disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <Send className="w-4 h-4 text-white" />
        </button>
      </form>
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main Page
// ─────────────────────────────────────────────────────────────────────────────

export default function PDFUpload() {
  const { uploadMaterial, fetchMaterials, deleteMaterial, materials } = useMaterialStore();
  const user = useAuthStore((s) => s.user);

  const [queue,         setQueue]         = useState<QueueFile[]>([]);
  const [dragActive,    setDragActive]    = useState(false);
  const [viewerPdf,     setViewerPdf]     = useState<PDFMeta | null>(null);
  const [activeChatPdf, setActiveChatPdf] = useState<PDFMeta | null>(null);

  useEffect(() => {
    fetchMaterials({ subject: "pdf" });
    const id = setInterval(() => fetchMaterials({ subject: "pdf" }), 8000);
    return () => clearInterval(id);
  }, [fetchMaterials]);

  const myUploads = materials.filter(
    (m) => m.subject === "pdf" && m.uploaded_by === user?.id
  ) as PDFMeta[];

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(e.type === "dragenter" || e.type === "dragover");
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (e.dataTransfer.files?.[0]) handleFiles(e.dataTransfer.files);
  };

  const handleFiles = (fileList: FileList) => {
    const pdfs = Array.from(fileList).filter((f) =>
      f.name.toLowerCase().endsWith(".pdf")
    );
    if (pdfs.length === 0) { toast.error("Only PDF files are accepted."); return; }

    const newItems: QueueFile[] = pdfs.map((file, i) => ({
      id:      Date.now() + i,
      name:    file.name,
      size:    (file.size / 1024).toFixed(1) + " KB",
      status:  "pending" as const,
      rawFile: file,
    }));
    setQueue((prev) => [...prev, ...newItems]);
    newItems.forEach(doUpload);
  };

  const doUpload = async (item: QueueFile) => {
    setQueue((prev) => prev.map((f) => f.id === item.id ? { ...f, status: "uploading" } : f));
    try {
      await uploadMaterial({
        title:    item.name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " "),
        file:     item.rawFile,
        subject:  "pdf",
        semester: 0,
      });
      setQueue((prev) => prev.map((f) => f.id === item.id ? { ...f, status: "completed" } : f));
      toast.success(`${item.name} uploaded!`);
      fetchMaterials({ subject: "pdf" });
    } catch {
      setQueue((prev) => prev.map((f) => f.id === item.id ? { ...f, status: "error" } : f));
      toast.error(`Failed to upload ${item.name}`);
    }
  };

  const removeFromQueue = (id: number) => setQueue((p) => p.filter((f) => f.id !== id));

  const openViewer = (pdf: PDFMeta) => {
    logActivity({ activity_type: "pdf_view", content_id: pdf.id, content_title: pdf.title, duration_secs: 0 });
    setViewerPdf((prev) => prev?.id === pdf.id ? null : pdf);
  };

  // Opens in Google Docs viewer — renders the PDF in the browser instead of downloading
  const openNewTab = (pdf: PDFMeta) => {
    logActivity({ activity_type: "pdf_view", content_id: pdf.id, content_title: pdf.title, duration_secs: 0 });
    const viewerUrl = `https://docs.google.com/viewer?url=${encodeURIComponent(pdf.file)}&embedded=false`;
    window.open(viewerUrl, "_blank", "noopener,noreferrer");
  };

  // Download — uses original filename (the exact name the student uploaded)
  // Cloudinary fl_attachment forces download; fl_attachment:filename.pdf sets the name
  const downloadPdf = async (pdf: PDFMeta) => {
    try {
      const filename = pdf.original_filename || `${pdf.title}.pdf`;

      const response = await api.get(`/materials/${pdf.id}/proxy/`, {
        responseType: "arraybuffer",
      });

      const blob = new Blob([response.data], { type: "application/pdf" });
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement("a");
      a.href     = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

    } catch {
      toast.error("Download failed. Try opening in a new tab.");
    }
  };

  const handleDelete = async (pdf: PDFMeta) => {
    if (!window.confirm(`Delete "${pdf.title}"?`)) return;
    try {
      await deleteMaterial(pdf.id);
      if (viewerPdf?.id === pdf.id) setViewerPdf(null);
      if (activeChatPdf?.id === pdf.id) setActiveChatPdf(null);
      toast.success("Deleted.");
    } catch { toast.error("Delete failed."); }
  };

  const formatDate = (iso: string) => {
    const diff  = Date.now() - new Date(iso).getTime();
    const hours = Math.floor(diff / 3600000);
    if (hours < 1) return "Just now";
    if (hours < 24) return `${hours}h ago`;
    const days = Math.floor(hours / 24);
    return days === 1 ? "Yesterday" : `${days} days ago`;
  };

  return (
    <>
      <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950">
        <div className="p-6 md:p-8 lg:p-10 max-w-[1400px] mx-auto">

          {/* Header */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-purple-500 flex items-center justify-center">
                <FileText className="w-5 h-5 text-white" />
              </div>
              <h1 className="text-3xl font-semibold text-slate-900 dark:text-slate-100">
                My PDF Documents
              </h1>
            </div>
            <div className="flex items-center gap-2 ml-13 mt-1">
              <Lock className="w-3.5 h-3.5 text-slate-500" />
              <p className="text-slate-500 text-sm">Your uploads are private — only you can see them.</p>
            </div>
          </motion.div>

          {/* Drop zone */}
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.1 }}
            className="mt-8"
          >
            <div
              onDragEnter={handleDrag} onDragLeave={handleDrag}
              onDragOver={handleDrag} onDrop={handleDrop}
              className={`relative bg-white dark:bg-slate-800/50 backdrop-blur-xl border-2 border-dashed rounded-2xl p-12 transition-all duration-300 ${
                dragActive
                  ? "border-cyan-500 bg-cyan-50/50 dark:bg-cyan-500/10 shadow-lg shadow-cyan-500/10 scale-[1.02]"
                  : "border-slate-300 dark:border-slate-700/50 hover:border-slate-400 dark:hover:border-slate-600/50 shadow-sm"
              }`}
            >
              <div className="text-center">
                <motion.div
                  animate={dragActive ? { scale: 1.1, rotate: 5 } : { scale: 1, rotate: 0 }}
                  transition={{ duration: 0.3 }}
                  className="inline-block mb-6"
                >
                  <div className="relative">
                    <div className="absolute inset-0 bg-gradient-to-br from-cyan-500 to-purple-500 rounded-2xl blur-xl opacity-20" />
                    <div className="relative w-20 h-20 mx-auto bg-gradient-to-br from-cyan-100 to-purple-100 dark:from-cyan-500/20 dark:to-purple-500/20 rounded-2xl flex items-center justify-center">
                      <Upload className="w-10 h-10 text-cyan-600 dark:text-cyan-400" />
                    </div>
                  </div>
                </motion.div>
                <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-200 mb-2">
                  Drop your PDF files here
                </h3>
                <p className="text-slate-500 dark:text-slate-500 mb-6 text-sm">
                  Files upload instantly — no extra steps
                </p>
                <input
                  type="file" multiple accept=".pdf"
                  onChange={(e) => e.target.files && handleFiles(e.target.files)}
                  className="hidden" id="file-upload"
                />
                <label htmlFor="file-upload">
                  <motion.span
                    whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                    className="inline-flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-cyan-500 to-purple-500 text-white rounded-xl cursor-pointer shadow-md hover:shadow-xl transition-all font-medium"
                  >
                    <Upload className="w-5 h-5" /> Browse Files
                  </motion.span>
                </label>
                <p className="mt-4 text-xs text-slate-400">PDF only · Max 20 MB</p>
              </div>
            </div>
          </motion.div>

          {/* Upload Queue */}
          <AnimatePresence>
            {queue.length > 0 && (
              <motion.div
                initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -20 }}
                className="mt-6 bg-white dark:bg-slate-800/50 backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-xl p-5 shadow-sm"
              >
                <h2 className="text-slate-700 dark:text-slate-200 font-medium text-sm mb-3">Uploading</h2>
                <div className="space-y-2.5">
                  {queue.map((file) => (
                    <motion.div
                      key={file.id}
                      initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 16 }}
                      className="flex items-center gap-3 p-3 bg-slate-50 dark:bg-slate-900/50 rounded-lg border border-slate-200 dark:border-slate-700/30"
                    >
                      <File className="w-7 h-7 text-cyan-500 flex-shrink-0" />
                      <div className="flex-1 min-w-0">
                        <p className="text-slate-800 dark:text-slate-200 text-sm truncate">{file.name}</p>
                        <p className="text-slate-400 text-xs">{file.size}</p>
                      </div>
                      {file.status === "uploading" && <Loader      className="w-4 h-4 text-cyan-500 animate-spin flex-shrink-0" />}
                      {file.status === "completed" && <CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0" />}
                      {file.status === "error"     && <AlertCircle className="w-4 h-4 text-red-400 flex-shrink-0" />}
                      <button onClick={() => removeFromQueue(file.id)} className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-500/20 transition-colors">
                        <X className="w-3.5 h-3.5 text-slate-400 hover:text-red-500" />
                      </button>
                    </motion.div>
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* My Uploads */}
          <motion.div
            initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}
            className="mt-6 bg-white dark:bg-slate-800/50 backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-xl p-6 shadow-sm"
          >
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-slate-900 dark:text-slate-100 font-medium">My Uploads</h2>
              <span className="text-xs text-slate-400 bg-slate-100 dark:bg-slate-700/50 px-2 py-0.5 rounded-full">
                {myUploads.length} file{myUploads.length !== 1 ? "s" : ""}
              </span>
            </div>

            {myUploads.length === 0 ? (
              <div className="text-center py-10">
                <FileText className="w-10 h-10 text-slate-300 dark:text-slate-700 mx-auto mb-3" />
                <p className="text-slate-500 text-sm">No files uploaded yet.</p>
                <p className="text-slate-400 text-xs mt-1">Drop a PDF above to get started.</p>
              </div>
            ) : (
              <div className="space-y-2">
                {myUploads.map((file, index) => (
                  <motion.div
                    key={file.id}
                    initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: 0.05 * index }}
                    className={`flex items-center gap-3 p-3.5 rounded-xl border transition-all ${
                      viewerPdf?.id === file.id
                        ? "border-cyan-500/40 bg-cyan-500/5 dark:bg-cyan-500/10"
                        : "border-slate-200 dark:border-slate-700/30 bg-slate-50 dark:bg-slate-900/40 hover:border-slate-300 dark:hover:border-slate-600/40"
                    }`}
                  >
                    <div className="w-9 h-10 rounded-lg bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700/50 flex items-center justify-center flex-shrink-0">
                      <FileText className="w-4.5 h-4.5 text-purple-500" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <p className="text-slate-900 dark:text-slate-200 text-sm font-medium truncate">{file.title}</p>
                        <IndexBadge indexed={(file as any).is_indexed} />
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">{formatDate(file.created_at)}</p>
                    </div>

                    <div className="flex items-center gap-0.5 flex-shrink-0">
                      {/* Inline viewer — uses proxy, works with Cloudinary */}
                      <button
                        title="View inline (PDF.js)"
                        onClick={() => openViewer(file)}
                        className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700/50 text-slate-400 hover:text-cyan-500 transition-colors"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      {/* Open in new tab — Google Docs viewer (no download) */}
                      <button
                        title="Open in new tab"
                        onClick={() => openNewTab(file)}
                        className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700/50 text-slate-400 hover:text-blue-500 transition-colors"
                      >
                        <ExternalLink className="w-4 h-4" />
                      </button>

                      {/* Download */}
                      <button
                        title="Download PDF"
                        onClick={() => downloadPdf(file)}
                        className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700/50 text-slate-400 hover:text-emerald-500 transition-colors"
                      >
                        <Download className="w-4 h-4" />
                      </button>

                      {/* AI chat */}
                      <button
                        title={(file as any).is_indexed ? "Ask AI about this PDF" : "Still indexing…"}
                        onClick={() => (file as any).is_indexed && setActiveChatPdf(activeChatPdf?.id === file.id ? null : file)}
                        className={`p-1.5 rounded-lg transition-colors ${
                          (file as any).is_indexed
                            ? "hover:bg-slate-200 dark:hover:bg-slate-700/50 text-slate-400 hover:text-purple-500"
                            : "text-slate-600 opacity-35 cursor-not-allowed"
                        }`}
                      >
                        <Bot className="w-4 h-4" />
                      </button>

                      {/* Delete */}
                      <button
                        title="Delete"
                        onClick={() => handleDelete(file)}
                        className="p-1.5 rounded-lg hover:bg-red-100 dark:hover:bg-red-500/20 text-slate-400 hover:text-red-500 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        </div>
      </div>

      {/* PDF Canvas Viewer */}
      <AnimatePresence>
        {viewerPdf && (
          <PDFCanvasViewer
            materialId={viewerPdf.id}
            cloudinaryUrl={viewerPdf.file}
            originalFilename={viewerPdf.original_filename}
            title={viewerPdf.title}
            onClose={() => setViewerPdf(null)}
          />
        )}
      </AnimatePresence>

      {/* AI Chat */}
      <AnimatePresence>
        {activeChatPdf && (
          <AIChat pdf={activeChatPdf} onClose={() => setActiveChatPdf(null)} />
        )}
      </AnimatePresence>
    </>
  );
}