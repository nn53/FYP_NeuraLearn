// src/components/pastpapers/PaperButtons.tsx
// Uses inline_url and download_url that come directly from the Django serializer.
// No URL transformation needed in the frontend anymore.

import { useState } from "react";
import { motion } from "motion/react";
import { Download, Eye, Loader2 } from "lucide-react";
import { PastPaper } from "../../../store/pastpaperStore";

interface Props {
  paper: PastPaper;
}

export default function PaperButtons({ paper }: Props) {
  const [downloading, setDownloading] = useState(false);

  // These come pre-built from the Django serializer
  const viewUrl     = paper.inline_url;
  const downloadUrl = paper.download_url;
  const hasFile     = Boolean(paper.inline_url || paper.file || paper.file_url);

  // ── View in browser ────────────────────────────────────────────────────────
  const handleView = () => {
    if (!hasFile) return;

    if (viewUrl) {
      window.open(viewUrl, "_blank", "noopener,noreferrer");
      return;
    }

    // Fallback: Google Docs Viewer (works for any public URL)
    const raw = paper.file_url || paper.file || "";
    window.open(
      `https://docs.google.com/viewer?url=${encodeURIComponent(raw)}&embedded=false`,
      "_blank",
      "noopener,noreferrer"
    );
  };

  // ── Force download ─────────────────────────────────────────────────────────
  const handleDownload = async () => {
    if (!hasFile) return;
    setDownloading(true);

    const fileName = `${paper.title.replace(/\s+/g, "_")}.pdf`;

    try {
      if (downloadUrl) {
        // Cloudinary fl_attachment URL — open directly, browser will save it
        triggerAnchor(downloadUrl, fileName);
      } else {
        // Blob fallback for non-Cloudinary URLs
        const raw = paper.file_url || paper.file || "";
        const res  = await fetch(raw);
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const blob    = await res.blob();
        const blobUrl = URL.createObjectURL(blob);
        triggerAnchor(blobUrl, fileName);
        URL.revokeObjectURL(blobUrl);
      }
    } catch (err) {
      console.error("[PaperButtons] download failed:", err);
      // Last resort — just open the raw URL
      const raw = paper.file_url || paper.file || "";
      if (raw) window.open(raw, "_blank", "noopener,noreferrer");
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="flex gap-2">
      {/* Download */}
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

      {/* Eye — view in browser */}
      <motion.button
        whileHover={hasFile ? { scale: 1.02 } : {}}
        whileTap={hasFile ? { scale: 0.98 } : {}}
        onClick={handleView}
        disabled={!hasFile}
        title={!hasFile ? "File not available" : "View in browser"}
        className="flex items-center justify-center px-4 py-2.5 bg-slate-100 dark:bg-slate-700/50 text-slate-600 dark:text-slate-300 rounded-xl hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
      >
        <Eye className="w-4 h-4" />
      </motion.button>
    </div>
  );
}

function triggerAnchor(url: string, fileName: string) {
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  a.target = "_blank";
  a.rel = "noopener noreferrer";
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}