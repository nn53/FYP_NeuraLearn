// src/app/components/ui/AdminPastPapers.tsx
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  FileStack, Plus, Trash2, Edit, Download, Eye,
  Calendar, Search, Filter, Upload, X, AlertTriangle,
  CheckCircle2, FileText, Loader2,
} from "lucide-react";
import { toast } from "sonner";
import { usePastPaperStore, PastPaper, ExamType, UploadPastPaperPayload } from "../../store/pastpaperStore";
import { viewPdf, downloadPdf } from "./../utils/pastpaperActions";

// ─── Form ─────────────────────────────────────────────────────────────────────

interface FormData {
  title:      string;
  subject:    string;
  department: string;
  semester:   string;
  year:       string;
  exam_type:  ExamType;
  pages:      string;
}

const THIS_YEAR = new Date().getFullYear();

const EMPTY_FORM: FormData = {
  title: "", subject: "", department: "Computer Science",
  semester: "1", year: String(THIS_YEAR), exam_type: "Final", pages: "",
};

const DEPARTMENTS = [
  "Computer Science", "Software Engineering", "Electrical Engineering",
  "Natural Sciences", "Business", "Medicine",
];
const EXAM_TYPES: ExamType[] = ["Final", "Midterm", "Quiz"];

function typeBadge(type: ExamType) {
  if (type === "Final")   return "bg-purple-500/20 text-purple-400";
  if (type === "Midterm") return "bg-cyan-500/20 text-cyan-400";
  return "bg-amber-500/20 text-amber-400";
}

// ─── Upload Modal ─────────────────────────────────────────────────────────────

function PaperModal({ editing, onClose, onSave, isSaving }: {
  editing:  PastPaper | null;
  onClose:  () => void;
  onSave:   (data: FormData, file: File | null) => Promise<void>;
  isSaving: boolean;
}) {
  const [form, setForm] = useState<FormData>(
    editing
      ? {
          title:      editing.title,
          subject:    editing._subject    ?? "",
          department: editing._department ?? "Computer Science",
          semester:   String(editing.semester),
          year:       String(editing._year ?? THIS_YEAR),
          exam_type:  editing._exam_type  ?? "Final",
          pages:      String(editing._pages ?? ""),
        }
      : EMPTY_FORM
  );
  const [file,     setFile]     = useState<File | null>(null);
  const [fileName, setFileName] = useState(editing ? (editing._subject ?? "") : "");
  const [dragOver, setDragOver] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const set_ = (k: keyof FormData, v: string) => setForm(f => ({ ...f, [k]: v }));

  const handleFile = (f: File | null) => {
    if (!f) return;
    if (!f.name.toLowerCase().endsWith(".pdf")) { toast.error("Only PDF files accepted"); return; }
    if (f.size > 20 * 1024 * 1024)             { toast.error("File must be under 20 MB"); return; }
    setFile(f);
    setFileName(f.name);
    if (!form.title) set_("title", f.name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " "));
  };

  const handleSubmit = async () => {
    if (!form.title.trim())                       { toast.error("Title is required");        return; }
    if (!form.subject.trim())                     { toast.error("Subject is required");      return; }
    if (!form.pages || isNaN(Number(form.pages))) { toast.error("Enter a valid page count"); return; }
    if (!editing && !file)                        { toast.error("Please select a PDF file"); return; }
    await onSave(form, file);
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 24 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 16 }}
        transition={{ type: "spring", stiffness: 340, damping: 28 }}
        onClick={e => e.stopPropagation()}
        className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-lg max-h-[90vh] flex flex-col overflow-hidden">

        {/* Header */}
        <div className="p-6 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-purple-500 flex items-center justify-center">
              <FileStack className="w-5 h-5 text-white" />
            </div>
            <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
              {editing ? "Edit Past Paper" : "Add Past Paper"}
            </h2>
          </div>
          <motion.button whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }} onClick={onClose}
            className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center transition-colors">
            <X className="w-4 h-4 text-slate-600 dark:text-slate-400" />
          </motion.button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          {/* Drop zone */}
          <div
            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={e => { e.preventDefault(); setDragOver(false); handleFile(e.dataTransfer.files[0] ?? null); }}
            onClick={() => fileRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
              dragOver    ? "border-cyan-500 bg-cyan-500/5" :
              fileName    ? "border-green-500/50 bg-green-500/5" :
              "border-slate-300 dark:border-slate-600 hover:border-cyan-500/60 hover:bg-cyan-500/5"
            }`}>
            <input ref={fileRef} type="file" accept=".pdf" className="hidden"
              onChange={e => handleFile(e.target.files?.[0] ?? null)} />
            {fileName ? (
              <div className="flex items-center justify-center gap-3">
                <CheckCircle2 className="w-8 h-8 text-green-500" />
                <div className="text-left">
                  <p className="text-slate-900 dark:text-slate-100 font-medium text-sm truncate max-w-[260px]">{fileName}</p>
                  <p className="text-xs text-slate-500">Click to replace</p>
                </div>
              </div>
            ) : (
              <>
                <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-slate-600 dark:text-slate-400 text-sm">
                  Drag & drop a PDF or <span className="text-cyan-500 font-medium">browse</span>
                </p>
                <p className="text-xs text-slate-400 mt-1">PDF only · max 20 MB</p>
              </>
            )}
          </div>

          {/* Title */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Title <span className="text-red-400">*</span>
            </label>
            <input type="text" value={form.title} onChange={e => set_("title", e.target.value)}
              placeholder="e.g. Data Structures Final 2023"
              className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-300 dark:border-slate-600/50 rounded-lg px-4 py-2.5 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all" />
          </div>

          {/* Subject + Department */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Subject <span className="text-red-400">*</span>
              </label>
              <input type="text" value={form.subject} onChange={e => set_("subject", e.target.value)}
                placeholder="e.g. Physics"
                className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-300 dark:border-slate-600/50 rounded-lg px-4 py-2.5 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Department</label>
              <select value={form.department} onChange={e => set_("department", e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-300 dark:border-slate-600/50 rounded-lg px-4 py-2.5 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all">
                {DEPARTMENTS.map(d => <option key={d}>{d}</option>)}
              </select>
            </div>
          </div>

          {/* Semester + Year + ExamType + Pages */}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Semester</label>
              <select value={form.semester} onChange={e => set_("semester", e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-300 dark:border-slate-600/50 rounded-lg px-4 py-2.5 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all">
                {[1,2,3,4,5,6,7,8].map(s => <option key={s} value={s}>Semester {s}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Year</label>
              <input type="number" min="2000" max="2100" value={form.year}
                onChange={e => set_("year", e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-300 dark:border-slate-600/50 rounded-lg px-4 py-2.5 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all" />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">Exam Type</label>
              <select value={form.exam_type} onChange={e => set_("exam_type", e.target.value as ExamType)}
                className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-300 dark:border-slate-600/50 rounded-lg px-4 py-2.5 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all">
                {EXAM_TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Pages <span className="text-red-400">*</span>
              </label>
              <input type="number" min="1" value={form.pages}
                onChange={e => set_("pages", e.target.value)} placeholder="12"
                className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-300 dark:border-slate-600/50 rounded-lg px-4 py-2.5 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all" />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-slate-200 dark:border-slate-700 flex gap-3 flex-shrink-0">
          <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} onClick={onClose}
            className="flex-1 px-5 py-2.5 bg-slate-100 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300 rounded-lg transition-colors">
            Cancel
          </motion.button>
          <motion.button
            whileHover={{ scale: 1.02, boxShadow: "0 8px 24px rgba(6,182,212,0.25)" }}
            whileTap={{ scale: 0.97 }} onClick={handleSubmit} disabled={isSaving}
            className="flex-1 px-5 py-2.5 bg-gradient-to-r from-cyan-500 to-purple-500 text-white rounded-lg font-medium shadow-md flex items-center justify-center gap-2 disabled:opacity-70 transition-all">
            {isSaving
              ? <><Loader2 className="w-4 h-4 animate-spin" />{editing ? "Saving…" : "Uploading…"}</>
              : <>{editing ? <CheckCircle2 className="w-4 h-4" /> : <Upload className="w-4 h-4" />}{editing ? "Save Changes" : "Upload Paper"}</>
            }
          </motion.button>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Delete Modal ─────────────────────────────────────────────────────────────

function DeleteModal({ paper, onCancel, onConfirm }: {
  paper: PastPaper; onCancel: () => void; onConfirm: () => void;
}) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4" onClick={onCancel}>
      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.92, y: 12 }}
        transition={{ type: "spring", stiffness: 360, damping: 28 }}
        onClick={e => e.stopPropagation()}
        className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-sm overflow-hidden">
        <div className="h-1.5 bg-gradient-to-r from-red-500 to-rose-500" />
        <div className="p-6">
          <motion.div animate={{ rotate: [0, -4, 4, -3, 3, 0] }} transition={{ duration: 0.5, delay: 0.1 }}
            className="w-14 h-14 rounded-2xl bg-red-100 dark:bg-red-500/15 flex items-center justify-center mx-auto mb-4">
            <AlertTriangle className="w-7 h-7 text-red-500" />
          </motion.div>
          <h3 className="text-lg font-semibold text-slate-900 dark:text-slate-100 text-center mb-2">Delete Past Paper?</h3>
          <p className="text-slate-800 dark:text-slate-200 text-sm font-medium text-center mb-4 truncate px-2">"{paper.title}"</p>
          <p className="text-xs text-slate-400 text-center mb-6">This cannot be undone.</p>
          <div className="flex gap-3">
            <motion.button whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }} onClick={onCancel}
              className="flex-1 px-4 py-2.5 bg-slate-100 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300 rounded-lg transition-colors">
              Cancel
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.03, boxShadow: "0 6px 20px rgba(239,68,68,0.35)" }}
              whileTap={{ scale: 0.97 }} onClick={onConfirm}
              className="flex-1 px-4 py-2.5 bg-gradient-to-r from-red-500 to-rose-500 text-white rounded-lg font-medium flex items-center justify-center gap-2 shadow-md">
              <Trash2 className="w-4 h-4" /> Delete
            </motion.button>
          </div>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Paper Card ───────────────────────────────────────────────────────────────

function PaperCard({ paper, index, onEdit, onDelete }: {
  paper: PastPaper; index: number;
  onEdit: (p: PastPaper) => void;
  onDelete: (p: PastPaper) => void;
}) {
  const [downloading, setDownloading] = useState(false);

  // Resolve URL — prefer pre-built URLs from serializer, fall back to raw field
  const rawUrl   = paper.file_url ?? paper.file ?? "";
  const viewUrl  = paper.inline_url   || rawUrl;
  const dlUrl    = paper.download_url || rawUrl;
  const hasFile  = Boolean(rawUrl);
  const fileName = `${paper.title.replace(/\s+/g, "_")}.pdf`;

  const handleDownload = async () => {
    if (!hasFile) return;
    setDownloading(true);
    await downloadPdf(dlUrl, fileName);   // always string
    setDownloading(false);
  };

  return (
    <motion.div layout
      initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95 }}
      transition={{ delay: index * 0.05 }}
      whileHover={{ y: -4, boxShadow: "0 12px 32px rgba(0,0,0,0.08)" }}
      className="bg-white dark:bg-slate-800/50 backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-2xl p-6 shadow-sm hover:border-cyan-400/40 dark:hover:border-cyan-500/30 transition-all duration-200">

      <div className="flex items-start gap-4 mb-4">
        <div className="w-12 h-12 bg-gradient-to-br from-cyan-500/20 to-purple-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
          <FileStack className="w-6 h-6 text-cyan-500" />
        </div>
        <div className="flex-1 min-w-0">
          {paper._exam_type && (
            <span className={`inline-block px-2.5 py-1 rounded-lg text-xs font-medium ${typeBadge(paper._exam_type)}`}>
              {paper._exam_type}
            </span>
          )}
        </div>
        <div className="flex items-center gap-1.5">
          <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.92 }} onClick={() => onEdit(paper)}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-cyan-500 hover:bg-cyan-50 dark:hover:bg-cyan-500/15 transition-colors">
            <Edit className="w-4 h-4" />
          </motion.button>
          <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.92 }} onClick={() => onDelete(paper)}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-500/10 transition-colors">
            <Trash2 className="w-4 h-4" />
          </motion.button>
        </div>
      </div>

      <h3 className="text-slate-900 dark:text-slate-100 font-semibold mb-3 line-clamp-2">{paper.title}</h3>

      <div className="space-y-2 mb-4">
        <div className="flex items-center gap-2 text-slate-600 dark:text-slate-400 text-sm flex-wrap">
          {paper._department && (
            <span className="px-2.5 py-0.5 bg-slate-100 dark:bg-slate-900/50 rounded-lg text-xs font-medium">{paper._department}</span>
          )}
          {paper._subject && <span className="text-xs text-slate-400">{paper._subject}</span>}
          {(paper._pages ?? 0) > 0 && <><span className="text-slate-400">·</span><span className="text-xs">{paper._pages} pages</span></>}
        </div>
        <div className="flex items-center gap-2 text-slate-500 text-sm">
          <Calendar className="w-4 h-4 flex-shrink-0" />
          <span>Semester {paper.semester}{(paper._year ?? 0) > 0 ? ` · ${paper._year}` : ""}</span>
        </div>
        {rawUrl && (
          <div className="flex items-center gap-2 text-slate-500 text-sm">
            <FileText className="w-4 h-4 flex-shrink-0" />
            <span className="truncate text-xs">{fileName}</span>
          </div>
        )}
      </div>

      <div className="flex gap-2">
        <motion.button
          whileHover={hasFile ? { scale: 1.02, boxShadow: "0 4px 16px rgba(6,182,212,0.25)" } : {}}
          whileTap={hasFile ? { scale: 0.97 } : {}}
          onClick={handleDownload} disabled={downloading || !hasFile}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-gradient-to-r from-cyan-500 to-purple-500 text-white rounded-lg text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all">
          {downloading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
          {downloading ? "Downloading…" : "Download"}
        </motion.button>

        <motion.button
          whileHover={hasFile ? { scale: 1.04 } : {}}
          whileTap={hasFile ? { scale: 0.96 } : {}}
          onClick={() => hasFile && viewPdf(viewUrl)}
          disabled={!hasFile}
          title={!hasFile ? "File not available" : "View in browser"}
          className="flex items-center justify-center gap-2 px-4 py-2 bg-slate-700/50 text-slate-300 rounded-lg hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors">
          <Eye className="w-4 h-4" />
        </motion.button>
      </div>

      {!hasFile && (
        <p className="text-xs text-red-400 mt-2 text-center">No file — re-upload this paper</p>
      )}
    </motion.div>
  );
}

// ─── Main ─────────────────────────────────────────────────────────────────────

export default function AdminPastPapers() {
  const { papers, fetchPapers, uploadPaper, deletePaper, isLoading, isUploading } = usePastPaperStore();

  const [search,         setSearch]         = useState("");
  const [filterDept,     setFilterDept]     = useState("all");
  const [filterSemester, setFilterSemester] = useState("all");
  const [filterType,     setFilterType]     = useState("all");
  const [showAddModal,   setShowAddModal]   = useState(false);
  const [editingPaper,   setEditingPaper]   = useState<PastPaper | null>(null);
  const [deletingPaper,  setDeletingPaper]  = useState<PastPaper | null>(null);

  useEffect(() => { fetchPapers(); }, [fetchPapers]);

  const departments = ["all", ...Array.from(new Set(papers.map(p => p._department).filter(Boolean))) as string[]];
  const semesters   = ["all", ...Array.from(new Set(papers.map(p => String(p.semester)))).sort()];
  const types       = ["all", "Final", "Midterm", "Quiz"];

  const filtered = papers.filter(p => {
    const q = search.toLowerCase();
    return (
      (!q || p.title.toLowerCase().includes(q) || (p._subject ?? "").toLowerCase().includes(q)) &&
      (filterDept     === "all" || p._department      === filterDept) &&
      (filterSemester === "all" || String(p.semester) === filterSemester) &&
      (filterType     === "all" || p._exam_type       === filterType)
    );
  });

  const handleSave = async (data: FormData, file: File | null) => {
    if (editingPaper) {
      toast.info("To change the file, delete and re-upload.");
      setEditingPaper(null);
      return;
    }
    try {
      await uploadPaper({
        title:      data.title.trim(),
        subject:    data.subject.trim(),
        department: data.department,
        semester:   Number(data.semester),
        year:       Number(data.year),
        exam_type:  data.exam_type,
        pages:      Number(data.pages),
        file:       file!,
      });
      toast.success("Past paper uploaded!");
      setShowAddModal(false);
    } catch {
      toast.error("Upload failed. Check your connection and try again.");
    }
  };

  const handleDelete = async () => {
    if (!deletingPaper) return;
    try {
      await deletePaper(deletingPaper.id);
      toast.success("Past paper deleted.");
    } catch {
      toast.error("Delete failed.");
    } finally {
      setDeletingPaper(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Stats */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}
        className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: "Total Papers", value: papers.length,                                        color: "text-cyan-600 dark:text-cyan-400"    },
          { label: "Final Exams",  value: papers.filter(p => p._exam_type === "Final").length,  color: "text-purple-600 dark:text-purple-400" },
          { label: "Midterms",     value: papers.filter(p => p._exam_type === "Midterm").length,color: "text-cyan-600 dark:text-cyan-400"    },
          { label: "Quizzes",      value: papers.filter(p => p._exam_type === "Quiz").length,   color: "text-amber-600 dark:text-amber-400"  },
        ].map((s, i) => (
          <div key={i} className="bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 rounded-xl px-4 py-4 shadow-sm">
            <div className={`text-2xl font-semibold ${s.color} mb-1`}>{s.value}</div>
            <div className="text-slate-500 dark:text-slate-400 text-xs">{s.label}</div>
          </div>
        ))}
      </motion.div>

      {/* Filters */}
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
        className="bg-white dark:bg-slate-800/50 backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-2xl p-5 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-4 h-4 text-cyan-500" />
          <span className="text-slate-700 dark:text-slate-300 text-sm font-medium">Filters</span>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <input type="text" value={search} onChange={e => setSearch(e.target.value)} placeholder="Search papers…"
              className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-600/50 rounded-xl pl-10 pr-4 py-2.5 text-slate-900 dark:text-slate-100 placeholder-slate-400 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all" />
          </div>
          {[
            { val: filterDept,     set: setFilterDept,     opts: departments, label: "All Departments" },
            { val: filterSemester, set: setFilterSemester, opts: semesters,   label: "All Semesters"  },
            { val: filterType,     set: setFilterType,     opts: types,       label: "All Types"      },
          ].map(({ val, set: setVal, opts, label }) => (
            <select key={label} value={val} onChange={e => setVal(e.target.value)}
              className="bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-600/50 rounded-xl px-4 py-2.5 text-slate-700 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all">
              {opts.map(o => (
                <option key={o} value={o}>
                  {o === "all" ? label : o.startsWith("1") || o.startsWith("2") || (Number(o) > 0 && Number(o) <= 8) ? `Semester ${o}` : o}
                </option>
              ))}
            </select>
          ))}
        </div>
      </motion.div>

      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-slate-900 dark:text-slate-100 text-xl font-semibold mb-1">Past Papers Management</h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm">{papers.length} papers total</p>
        </div>
        <motion.button
          whileHover={{ scale: 1.03, boxShadow: "0 8px 24px rgba(6,182,212,0.3)" }} whileTap={{ scale: 0.97 }}
          onClick={() => setShowAddModal(true)}
          className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-cyan-500 to-purple-500 text-white rounded-xl shadow-lg font-medium transition-all cursor-pointer">
          <Plus className="w-5 h-5" /> Add Past Paper
        </motion.button>
      </motion.div>

      {/* Loading */}
      {isLoading && (
        <div className="flex justify-center py-12">
          <Loader2 className="w-8 h-8 text-cyan-500 animate-spin" />
        </div>
      )}

      {/* Grid */}
      {!isLoading && (
        <AnimatePresence mode="popLayout">
          {filtered.length > 0 ? (
            <motion.div key="grid" layout className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <AnimatePresence>
                {filtered.map((p, i) => (
                  <PaperCard key={p.id} paper={p} index={i} onEdit={setEditingPaper} onDelete={setDeletingPaper} />
                ))}
              </AnimatePresence>
            </motion.div>
          ) : (
            <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-16">
              <FileStack className="w-16 h-16 text-slate-600 mx-auto mb-4" />
              <p className="text-slate-400 mb-2">No papers match your filters</p>
              <button onClick={() => { setSearch(""); setFilterDept("all"); setFilterSemester("all"); setFilterType("all"); }}
                className="text-cyan-400 text-sm hover:underline">Clear filters</button>
            </motion.div>
          )}
        </AnimatePresence>
      )}

      {/* Modals */}
      <AnimatePresence>
        {(showAddModal || editingPaper) && (
          <PaperModal key="paper-modal" editing={editingPaper}
            onClose={() => { setShowAddModal(false); setEditingPaper(null); }}
            onSave={handleSave} isSaving={isUploading} />
        )}
        {deletingPaper && (
          <DeleteModal key="delete-modal" paper={deletingPaper}
            onCancel={() => setDeletingPaper(null)} onConfirm={handleDelete} />
        )}
      </AnimatePresence>
    </div>
  );
}