// src/app/components/ui/SaveButton.tsx

import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Bookmark, BookmarkCheck, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { useSavedContentStore } from "../../../store/savedContentStore";
import type { ContentType } from "../../../types/savedContent";

interface Props {
  content_type: ContentType;
  content_id: number;
  /** Optional: if you already have the save-record id, unsave is faster */
  saveRecordId?: number;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: { icon: "w-3.5 h-3.5", btn: "px-2.5 py-1.5 text-xs gap-1.5" },
  md: { icon: "w-4 h-4",     btn: "px-3 py-2 text-sm gap-2"        },
  lg: { icon: "w-5 h-5",     btn: "px-4 py-2.5 text-sm gap-2"      },
};

export default function SaveButton({
  content_type,
  content_id,
  saveRecordId,
  size = "md",
  showLabel = true,
  className = "",
}: Props) {
  const { isSaved, saveContent, unsaveById, unsaveByContent } =
    useSavedContentStore();

  const saved = isSaved(content_type, content_id);
  const [loading, setLoading] = useState(false);
  const sz = SIZE_MAP[size];

  const handleToggle = async () => {
    setLoading(true);
    try {
      if (saved) {
        if (saveRecordId) {
          await unsaveById(saveRecordId);
        } else {
          await unsaveByContent({ content_type, content_id });
        }
        toast.success("Removed from saved");
      } else {
        await saveContent({ content_type, content_id });
        toast.success("Saved successfully!");
      }
    } catch {
      toast.error(saved ? "Could not unsave" : "Could not save");
    } finally {
      setLoading(false);
    }
  };

  return (
    <motion.button
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.94 }}
      onClick={handleToggle}
      disabled={loading}
      title={saved ? "Remove from saved" : "Save for later"}
      className={`
        inline-flex items-center rounded-lg font-medium transition-all
        disabled:opacity-60 disabled:cursor-not-allowed
        ${sz.btn}
        ${
          saved
            ? "bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border border-cyan-500/30 hover:bg-cyan-500/25"
            : "bg-slate-100 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-600/40 hover:bg-slate-200 dark:hover:bg-slate-700"
        }
        ${className}
      `}
    >
      <AnimatePresence mode="wait" initial={false}>
        {loading ? (
          <motion.span
            key="loader"
            initial={{ opacity: 0, rotate: -90 }}
            animate={{ opacity: 1, rotate: 0 }}
            exit={{ opacity: 0 }}
          >
            <Loader2 className={`${sz.icon} animate-spin`} />
          </motion.span>
        ) : saved ? (
          <motion.span
            key="saved"
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.5, opacity: 0 }}
            className="flex items-center gap-inherit"
          >
            <BookmarkCheck className={`${sz.icon} fill-cyan-500 text-cyan-500`} />
          </motion.span>
        ) : (
          <motion.span
            key="unsaved"
            initial={{ scale: 0.5, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.5, opacity: 0 }}
            className="flex items-center gap-inherit"
          >
            <Bookmark className={sz.icon} />
          </motion.span>
        )}
      </AnimatePresence>

      {showLabel && (
        <span>{loading ? "…" : saved ? "Saved" : "Save"}</span>
      )}
    </motion.button>
  );
}