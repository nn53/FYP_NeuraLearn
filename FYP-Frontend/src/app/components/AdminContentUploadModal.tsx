// src/app/components/ui/AdminContentUploadModal.tsx
import { useState, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import {
  X,
  Upload,
  FileText,
  Video,
  BookOpen,
  Loader2,
  CheckCircle2,
  Zap,
  Cloud,
  AlertCircle,
  GraduationCap,
} from "lucide-react";
import { toast } from "sonner";
import { useMaterialStore, MaterialSubject } from "../../store/materialStore";

export interface UploadedContent {
  id: number;
  title: string;
  type: string;
  department: string;
  semester: number;           // ← now always present
  uploadedBy: string;
  date: string;
  downloads: number;
  views?: number;
  fileName?: string;
}

interface Props {
  onClose: () => void;
  onUpload: (content: UploadedContent) => void;
  departments: string[];
  /** Optional: pre-select a semester from the parent page */
  defaultSemester?: number;
}

const TYPE_TO_SUBJECT: Record<string, MaterialSubject> = {
  PDF:   "pdf",
  Video: "video",
  Notes: "notes",
};

const CONTENT_TYPES = [
  {
    id: "PDF",
    label: "PDF",
    icon: FileText,
    colorOn:  "text-red-500",
    colorOff: "text-red-400",
  },
  {
    id: "Video",
    label: "Video",
    icon: Video,
    colorOn:  "text-purple-500",
    colorOff: "text-purple-400",
  },
  {
    id: "Notes",
    label: "Notes",
    icon: BookOpen,
    colorOn:  "text-cyan-500",
    colorOff: "text-cyan-400",
  },
];

/** All 8 semesters displayed as chips */
const SEMESTERS = [1, 2, 3, 4, 5, 6, 7, 8];

export default function AdminContentUploadModal({
  onClose,
  onUpload,
  departments,
  defaultSemester,
}: Props) {
  const { uploadMaterial, isUploading } = useMaterialStore();

  const [title,      setTitle]    = useState("");
  const [department, setDept]     = useState("");
  const [semester,   setSemester] = useState<number | null>(defaultSemester ?? null);
  const [type,       setType]     = useState("PDF");
  const [file,       setFile]     = useState<File | null>(null);
  const [isAI,       setIsAI]     = useState(false);
  const [isDragOver, setDragOver] = useState(false);
  const [success,    setSuccess]  = useState(false);
  const [errors,     setErrors]   = useState<Record<string, string>>({});
  const fileRef = useRef<HTMLInputElement>(null);

  const clearErr = (k: string) => setErrors((e) => ({ ...e, [k]: "" }));
  const handleFile = (f: File)  => { setFile(f); clearErr("file"); };

  const validate = () => {
    const e: Record<string, string> = {};
    if (!title.trim()) e.title      = "Title is required";
    if (!department)   e.department = "Please select a department";
    if (!semester)     e.semester   = "Please select a semester";
    if (!file)         e.file       = "Please upload a file";
    setErrors(e);
    return !Object.keys(e).length;
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    try {
      const description =
        `[Dept: ${department}][Sem: ${semester}]${isAI ? " [AI Generated]" : ""}`;

      const uploaded = await uploadMaterial({
        title:       title.trim(),
        description,
        file:        file!,
        subject:     TYPE_TO_SUBJECT[type],
        semester:    semester!,     // ← pass selected semester
        department,                 // ← pass selected department
      });

      setSuccess(true);

      const content: UploadedContent = {
        id:         uploaded.id,
        title:      uploaded.title,
        type,
        department,
        semester:   semester!,
        uploadedBy: isAI ? "AI Generated" : "Admin",
        date:       uploaded.created_at.split("T")[0],
        downloads:  0,
        ...(type === "Video" ? { views: 0 } : {}),
        fileName:   file!.name,
      };

      setTimeout(() => {
        onUpload(content);
        toast.success(`Content uploaded for ${department} — Semester ${semester}!`);
        onClose();
      }, 900);
    } catch {
      toast.error("Upload failed. Please try again.");
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.93, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.93, y: 16 }}
        transition={{ type: "spring", stiffness: 340, damping: 28 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-lg max-h-[92vh] overflow-y-auto flex flex-col"
      >
        {/* ── Header ── */}
        <div className="p-6 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between sticky top-0 bg-white dark:bg-slate-800 z-10 rounded-t-2xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-purple-500 flex items-center justify-center shadow-md">
              <Upload className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                Upload Content
              </h2>
              {/* Show live dept + semester in header once both are chosen */}
              <p className="text-xs text-slate-400">
                {department && semester
                  ? `${department} · Semester ${semester}`
                  : department
                  ? `${department} · Select semester`
                  : semester
                  ? `Semester ${semester} · Select department`
                  : "Select department & semester"}
              </p>
            </div>
          </div>
          <motion.button
            whileHover={{ scale: 1.1 }}
            whileTap={{ scale: 0.9 }}
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4 text-slate-600 dark:text-slate-400" />
          </motion.button>
        </div>

        <AnimatePresence mode="wait">
          {success ? (
            /* ── Success state ── */
            <motion.div
              key="success"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              className="p-12 text-center"
            >
              <motion.div
                animate={{ scale: [1, 1.15, 1] }}
                transition={{ duration: 0.5 }}
                className="w-16 h-16 rounded-full bg-green-100 dark:bg-green-500/20 flex items-center justify-center mx-auto mb-4"
              >
                <CheckCircle2 className="w-8 h-8 text-green-500" />
              </motion.div>
              <p className="text-slate-900 dark:text-slate-100 font-semibold text-lg">
                Upload Successful!
              </p>
              <p className="text-slate-500 text-sm mt-1">
                Content is live for <span className="font-medium text-cyan-500">{department}</span>{" "}
                · Semester <span className="font-medium text-purple-500">{semester}</span>
              </p>
            </motion.div>
          ) : (
            /* ── Form ── */
            <motion.div key="form" className="p-6 space-y-5 flex-1">

              {/* Title */}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Content Title <span className="text-red-400">*</span>
                </label>
                <input
                  value={title}
                  onChange={(e) => { setTitle(e.target.value); clearErr("title"); }}
                  placeholder="e.g. Introduction to Machine Learning"
                  className={`w-full bg-slate-50 dark:bg-slate-900/50 border ${
                    errors.title
                      ? "border-red-500"
                      : "border-slate-300 dark:border-slate-600/50"
                  } rounded-lg px-4 py-2.5 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all`}
                />
                {errors.title && (
                  <p className="text-red-400 text-xs mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> {errors.title}
                  </p>
                )}
              </div>

              {/* Department */}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Department <span className="text-red-400">*</span>
                </label>
                <select
                  value={department}
                  onChange={(e) => { setDept(e.target.value); clearErr("department"); }}
                  className={`w-full bg-slate-50 dark:bg-slate-900/50 border ${
                    errors.department
                      ? "border-red-500"
                      : "border-slate-300 dark:border-slate-600/50"
                  } rounded-lg px-4 py-2.5 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all`}
                >
                  <option value="">Select department</option>
                  {departments.map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
                {errors.department && (
                  <p className="text-red-400 text-xs mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> {errors.department}
                  </p>
                )}
              </div>

              {/* ── Semester Chip Selector ── */}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5 flex items-center gap-1.5">
                  <GraduationCap className="w-4 h-4 text-slate-400" />
                  Semester <span className="text-red-400">*</span>
                </label>

                <div className="grid grid-cols-4 gap-2">
                  {SEMESTERS.map((sem) => {
                    const isSelected = semester === sem;
                    return (
                      <motion.button
                        key={sem}
                        type="button"
                        onClick={() => { setSemester(sem); clearErr("semester"); }}
                        whileHover={{ scale: 1.06 }}
                        whileTap={{ scale: 0.94 }}
                        className={`relative py-2.5 rounded-xl border-2 text-sm font-semibold transition-all overflow-hidden ${
                          isSelected
                            ? "border-purple-500 bg-purple-50 dark:bg-purple-500/15 text-purple-600 dark:text-purple-400 shadow-sm shadow-purple-500/20"
                            : errors.semester
                            ? "border-red-400/50 bg-red-50/20 dark:bg-red-500/5 text-slate-500 dark:text-slate-400 hover:border-purple-400/50"
                            : "border-slate-200 dark:border-slate-600/50 bg-slate-50 dark:bg-slate-900/30 text-slate-500 dark:text-slate-400 hover:border-purple-400/60 hover:bg-purple-50/50 dark:hover:bg-purple-500/10"
                        }`}
                      >
                        {/* Animated fill on selection */}
                        {isSelected && (
                          <motion.span
                            layoutId="sem-pill"
                            className="absolute inset-0 bg-purple-500/10 dark:bg-purple-500/20 rounded-[10px]"
                            transition={{ type: "spring", stiffness: 400, damping: 30 }}
                          />
                        )}
                        <span className="relative z-10">Sem {sem}</span>
                      </motion.button>
                    );
                  })}
                </div>

                {errors.semester && (
                  <p className="text-red-400 text-xs mt-1.5 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> {errors.semester}
                  </p>
                )}

                {/* Live preview badge */}
                {department && semester && (
                  <motion.div
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-2 inline-flex items-center gap-1.5 bg-gradient-to-r from-cyan-500/10 to-purple-500/10 border border-cyan-500/20 rounded-full px-3 py-1"
                  >
                    <span className="w-1.5 h-1.5 rounded-full bg-cyan-500 animate-pulse" />
                    <span className="text-xs text-slate-600 dark:text-slate-300">
                      Will be visible to{" "}
                      <span className="font-semibold text-cyan-600 dark:text-cyan-400">{department}</span>
                      {" · "}
                      <span className="font-semibold text-purple-600 dark:text-purple-400">Semester {semester}</span>
                      {" "}students
                    </span>
                  </motion.div>
                )}
              </div>

              {/* Content Type */}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Content Type
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {CONTENT_TYPES.map((ct) => {
                    const isSelected = type === ct.id;
                    return (
                      <motion.button
                        key={ct.id}
                        type="button"
                        onClick={() => setType(ct.id)}
                        whileHover={{ scale: 1.04 }}
                        whileTap={{ scale: 0.95 }}
                        className={`p-3 rounded-xl border-2 flex flex-col items-center gap-1.5 transition-all ${
                          isSelected
                            ? "border-cyan-500 bg-cyan-50 dark:bg-cyan-500/15 shadow-sm"
                            : "border-slate-200 dark:border-slate-600/50 bg-slate-50 dark:bg-slate-900/30 hover:border-slate-300 dark:hover:border-slate-500"
                        }`}
                      >
                        <ct.icon
                          className={`w-5 h-5 ${isSelected ? ct.colorOn : ct.colorOff}`}
                        />
                        <span
                          className={`text-xs font-medium ${
                            isSelected
                              ? "text-cyan-600 dark:text-cyan-400"
                              : "text-slate-500 dark:text-slate-400"
                          }`}
                        >
                          {ct.label}
                        </span>
                      </motion.button>
                    );
                  })}
                </div>
              </div>

              {/* File upload */}
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Upload File <span className="text-red-400">*</span>
                </label>
                <div
                  onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                  onDragLeave={() => setDragOver(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOver(false);
                    const f = e.dataTransfer.files[0];
                    if (f) handleFile(f);
                  }}
                  onClick={() => fileRef.current?.click()}
                  className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-all ${
                    isDragOver
                      ? "border-cyan-500 bg-cyan-50 dark:bg-cyan-500/10 scale-[1.01]"
                      : file
                      ? "border-green-500 bg-green-50 dark:bg-green-500/10"
                      : errors.file
                      ? "border-red-500 bg-red-50/30 dark:bg-red-500/5"
                      : "border-slate-300 dark:border-slate-600 hover:border-cyan-400 dark:hover:border-cyan-500/50 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                  }`}
                >
                  <input
                    ref={fileRef}
                    type="file"
                    className="hidden"
                    accept=".pdf,.mp4,.mov,.ppt,.pptx,.doc,.docx,.png,.jpg"
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      if (f) handleFile(f);
                    }}
                  />
                  {file ? (
                    <div className="flex items-center justify-center gap-3">
                      <CheckCircle2 className="w-6 h-6 text-green-500 flex-shrink-0" />
                      <div className="text-left">
                        <p className="text-slate-900 dark:text-slate-100 text-sm font-medium truncate max-w-[200px]">
                          {file.name}
                        </p>
                        <p className="text-slate-500 text-xs">
                          {(file.size / 1024 / 1024).toFixed(2)} MB
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => { e.stopPropagation(); setFile(null); }}
                        className="ml-auto text-slate-400 hover:text-red-400 transition-colors p-1"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <>
                      <Cloud className="w-8 h-8 mx-auto mb-2 text-slate-400" />
                      <p className="text-slate-600 dark:text-slate-400 text-sm">
                        <span className="text-cyan-500 font-medium">Click to upload</span>{" "}
                        or drag & drop
                      </p>
                      <p className="text-slate-400 text-xs mt-1">
                        PDF, MP4, MOV, PPT, DOC (max 100 MB)
                      </p>
                    </>
                  )}
                </div>
                {errors.file && (
                  <p className="text-red-400 text-xs mt-1 flex items-center gap-1">
                    <AlertCircle className="w-3 h-3" /> {errors.file}
                  </p>
                )}
              </div>

              {/* AI Generated toggle */}
              <div className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-900/40 rounded-xl border border-slate-200 dark:border-slate-700/40">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-cyan-500/20 to-purple-500/20 flex items-center justify-center">
                    <Zap className="w-4 h-4 text-cyan-500" />
                  </div>
                  <div>
                    <p className="text-slate-900 dark:text-slate-200 text-sm font-medium">
                      AI Generated
                    </p>
                    <p className="text-slate-500 text-xs">Mark as AI-generated material</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAI(!isAI)}
                  className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                    isAI ? "bg-cyan-500" : "bg-slate-300 dark:bg-slate-600"
                  }`}
                >
                  <motion.span
                    layout
                    className={`inline-block h-4 w-4 transform rounded-full bg-white shadow transition-transform ${
                      isAI ? "translate-x-6" : "translate-x-1"
                    }`}
                  />
                </button>
              </div>

              {/* Actions */}
              <div className="flex gap-3 pt-1">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={onClose}
                  className="flex-1 px-4 py-2.5 bg-slate-100 dark:bg-slate-700/60 text-slate-700 dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors font-medium"
                >
                  Cancel
                </motion.button>
                <motion.button
                  whileHover={{
                    scale: 1.02,
                    boxShadow: "0 8px 24px rgba(6,182,212,0.28)",
                  }}
                  whileTap={{ scale: 0.97 }}
                  onClick={handleSubmit}
                  disabled={isUploading}
                  className="flex-1 px-4 py-2.5 bg-gradient-to-r from-cyan-500 to-purple-500 text-white rounded-lg font-medium shadow-md flex items-center justify-center gap-2 transition-all disabled:opacity-70"
                >
                  {isUploading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" /> Uploading…
                    </>
                  ) : (
                    <>
                      <Upload className="w-4 h-4" /> Upload Content
                    </>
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