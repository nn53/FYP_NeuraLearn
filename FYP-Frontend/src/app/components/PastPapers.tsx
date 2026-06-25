// src/app/components/ui/PastPapers.tsx
import { useState, useEffect } from "react";
import { motion } from "motion/react";
import {
  FileStack, Download, Eye, Calendar,
  Filter, Search, Loader2, BookOpen,
} from "lucide-react";
import { usePastPaperStore, PastPaper, ExamType } from "../../store/pastpaperStore";
import { viewPdf, downloadPdf, fileNameFromUrl } from "./../utils/pastpaperActions";

const EXAM_TYPES: (ExamType | "all")[] = ["all", "Final", "Midterm", "Quiz"];

function typeBadgeClass(type: ExamType) {
  if (type === "Final")   return "bg-purple-50 dark:bg-purple-500/20 text-purple-600 dark:text-purple-400";
  if (type === "Midterm") return "bg-cyan-50 dark:bg-cyan-500/20 text-cyan-600 dark:text-cyan-400";
  return "bg-amber-50 dark:bg-amber-500/20 text-amber-600 dark:text-amber-400";
}

export default function PastPapers() {
  const { papers, fetchPapers, isLoading } = usePastPaperStore();

  const [search,           setSearch]           = useState("");
  const [selectedSubject,  setSelectedSubject]  = useState("all");
  const [selectedSemester, setSelectedSemester] = useState("all");
  const [selectedType,     setSelectedType]     = useState<ExamType | "all">("all");

  useEffect(() => { fetchPapers(); }, [fetchPapers]);

  const subjects  = ["all", ...Array.from(new Set(papers.map(p => p._subject).filter(Boolean))) as string[]];
  const semesters = ["all", ...Array.from(new Set(papers.map(p => String(p.semester)))).sort()];

  const filtered = papers.filter(p => {
    const q = search.toLowerCase();
    return (
      (!q || p.title.toLowerCase().includes(q) || (p._subject ?? "").toLowerCase().includes(q)) &&
      (selectedSubject  === "all" || p._subject         === selectedSubject) &&
      (selectedSemester === "all" || String(p.semester) === selectedSemester) &&
      (selectedType     === "all" || p._exam_type       === selectedType)
    );
  });

  return (
    <div className="p-8">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <div className="flex items-center gap-3 mb-2">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500/20 to-purple-500/20 flex items-center justify-center">
            <BookOpen className="w-5 h-5 text-cyan-500" />
          </div>
          <h1 className="text-slate-900 dark:text-slate-100 text-2xl font-bold">Past Papers</h1>
        </div>
        <p className="text-slate-500 dark:text-slate-400 ml-13">Access previous exams and study materials</p>
      </motion.div>

      {/* Filters */}
      <motion.div
        initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}
        className="bg-white dark:bg-slate-800/50 backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-2xl p-6 mb-6 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-5 h-5 text-cyan-500" />
          <h3 className="text-slate-900 dark:text-slate-100 font-semibold">Filters</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text" placeholder="Search papers..." value={search}
              onChange={e => setSearch(e.target.value)}
              className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-600/50 rounded-xl pl-12 pr-4 py-3 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all"
            />
          </div>
          <select value={selectedSubject} onChange={e => setSelectedSubject(e.target.value)}
            className="bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-600/50 rounded-xl px-4 py-3 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all">
            {subjects.map(s => <option key={s} value={s}>{s === "all" ? "All Subjects" : s}</option>)}
          </select>
          <select value={selectedSemester} onChange={e => setSelectedSemester(e.target.value)}
            className="bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-600/50 rounded-xl px-4 py-3 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all">
            {semesters.map(s => <option key={s} value={s}>{s === "all" ? "All Semesters" : `Semester ${s}`}</option>)}
          </select>
          <select value={selectedType} onChange={e => setSelectedType(e.target.value as ExamType | "all")}
            className="bg-slate-50 dark:bg-slate-900/50 border border-slate-200 dark:border-slate-600/50 rounded-xl px-4 py-3 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 transition-all">
            {EXAM_TYPES.map(t => <option key={t} value={t}>{t === "all" ? "All Types" : t}</option>)}
          </select>
        </div>
      </motion.div>

      {isLoading && (
        <div className="flex justify-center py-16">
          <Loader2 className="w-8 h-8 text-cyan-500 animate-spin" />
        </div>
      )}

      {!isLoading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((paper, index) => (
            <PaperCard key={paper.id} paper={paper} index={index} />
          ))}
        </div>
      )}

      {!isLoading && filtered.length === 0 && (
        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-center py-12">
          <FileStack className="w-16 h-16 text-slate-300 dark:text-slate-600 mx-auto mb-4" />
          <p className="text-slate-500 dark:text-slate-400">No papers found matching your filters</p>
        </motion.div>
      )}
    </div>
  );
}

// ─── Card ─────────────────────────────────────────────────────────────────────

function PaperCard({ paper, index }: { paper: PastPaper; index: number }) {
  const [downloading, setDownloading] = useState(false);

  // FIXED: always string via ?? "" — resolves TS2345
  const rawUrl   = paper.file_url ?? paper.file ?? "";
  const viewUrl  = paper.inline_url   || rawUrl;
  const dlUrl    = paper.download_url || rawUrl;
  const hasFile  = Boolean(rawUrl);
  const fileName = `${paper.title.replace(/\s+/g, "_")}.pdf`;

  const handleDownload = async () => {
    if (!hasFile) return;
    setDownloading(true);
    await downloadPdf(dlUrl, fileName);   // always string ✓
    setDownloading(false);
  };

  const handleView = () => {
    if (!hasFile) return;
    viewPdf(viewUrl);                     // always string ✓
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2 + index * 0.07 }}
      whileHover={{ y: -4, boxShadow: "0 12px 32px rgba(0,0,0,0.08)" }}
      className="bg-white dark:bg-slate-800/50 backdrop-blur-xl border border-slate-200 dark:border-slate-700/50 rounded-2xl p-6 shadow-sm transition-all duration-200 hover:border-cyan-400/40 dark:hover:border-cyan-500/30">

      <div className="flex items-start gap-4 mb-4">
        <div className="w-12 h-12 bg-gradient-to-br from-cyan-500/20 to-purple-500/20 rounded-xl flex items-center justify-center flex-shrink-0">
          <FileStack className="w-6 h-6 text-cyan-500" />
        </div>
        <div className="flex-1 min-w-0">
          {paper._exam_type && (
            <span className={`inline-block px-2.5 py-1 rounded-lg text-xs font-medium mb-1 ${typeBadgeClass(paper._exam_type)}`}>
              {paper._exam_type}
            </span>
          )}
        </div>
      </div>

      <h3 className="text-slate-900 dark:text-slate-100 font-semibold mb-3 line-clamp-2">{paper.title}</h3>

      <div className="space-y-1.5 mb-4">
        {paper._subject && (
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2.5 py-1 bg-slate-100 dark:bg-slate-900/50 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-400">
              {paper._subject}
            </span>
            {(paper._pages ?? 0) > 0 && (
              <span className="text-xs text-slate-400">{paper._pages} pages</span>
            )}
          </div>
        )}
        <div className="flex items-center gap-2 text-slate-500 dark:text-slate-500 text-sm">
          <Calendar className="w-4 h-4" />
          <span>
            Semester {paper.semester}
            {(paper._year ?? 0) > 0 ? ` · ${paper._year}` : ""}
          </span>
        </div>
        {paper._department && (
          <div className="text-xs text-slate-400 dark:text-slate-500 truncate">{paper._department}</div>
        )}
      </div>

      <div className="flex gap-2">
        <motion.button
          whileHover={hasFile ? { scale: 1.02, boxShadow: "0 6px 20px rgba(6,182,212,0.22)" } : {}}
          whileTap={hasFile ? { scale: 0.98 } : {}}
          onClick={handleDownload}
          disabled={downloading || !hasFile}
          title={!hasFile ? "File not available" : "Download PDF"}
          className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-cyan-500 to-purple-500 text-white rounded-xl shadow-sm font-medium text-sm disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        >
          {downloading
            ? <><Loader2 className="w-4 h-4 animate-spin" /><span>Downloading…</span></>
            : <><Download className="w-4 h-4" /><span>Download</span></>
          }
        </motion.button>

        <motion.button
          whileHover={hasFile ? { scale: 1.02 } : {}}
          whileTap={hasFile ? { scale: 0.98 } : {}}
          onClick={handleView}
          disabled={!hasFile}
          title={!hasFile ? "File not available" : "View in browser"}
          className="flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-100 dark:bg-slate-700/50 text-slate-600 dark:text-slate-300 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
        >
          <Eye className="w-4 h-4" />
        </motion.button>
      </div>

      {!hasFile && (
        <p className="text-xs text-red-400 mt-2 text-center">File URL missing — re-upload this paper</p>
      )}
    </motion.div>
  );
}