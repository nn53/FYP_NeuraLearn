// src/app/components/SavedContent.tsx
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Bookmark, Video, FileText, Trash2,
  ExternalLink, Clock, X, Loader2,
  RefreshCw, BookOpen, SearchX,
} from 'lucide-react';
import { toast } from 'sonner';
import { useSavedContentStore } from '../../store/savedContentStore';
import type { SavedContentItem, SummaryDetail, VideoDetail } from '../../types/savedContent';

export default function SavedContent() {
  const {
    items,
    totalCount,
    isLoading,
    isUnsaving,
    error,
    activeFilter,
    fetchSavedContent,
    unsaveById,
    clearError,
  } = useSavedContentStore();

  const [selectedItem, setSelectedItem] = useState<SavedContentItem | null>(null);

  // ── Fetch on mount ─────────────────────────────────────────────
  useEffect(() => {
    fetchSavedContent('all');
  }, [fetchSavedContent]);

  // ── Surface store errors as toasts ────────────────────────────
  useEffect(() => {
    if (error) { toast.error(error); clearError(); }
  }, [error, clearError]);

  // ── Unsave handler ────────────────────────────────────────────
  const handleRemove = async (item: SavedContentItem) => {
    try {
      await unsaveById(item.id);
      toast.success('Removed from saved content');
      if (selectedItem?.id === item.id) setSelectedItem(null);
    } catch {
      toast.error('Could not remove item');
    }
  };

  // ── Derived counts ────────────────────────────────────────────
  const videoCount   = items.filter(i => i.content_type === 'video').length;

  // ── Filter helper ─────────────────────────────────────────────
  const filteredItems =
    activeFilter === 'all'
      ? items
      : items.filter(i => i.content_type === activeFilter);

  // ── Tab config ────────────────────────────────────────────────
  const TABS = [
    { key: 'all'     as const, label: 'All',       count: totalCount,   icon: Bookmark  },
    { key: 'video'   as const, label: 'Videos',    count: videoCount,   icon: Video     },
  ];

  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950">
      <div className="p-6 md:p-8 lg:p-10 max-w-[1400px] mx-auto">

        {/* ── Page header ── */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-purple-500 flex items-center justify-center">
                <Bookmark className="w-5 h-5 text-white" />
              </div>
              <div>
                <h1 className="text-3xl font-semibold text-slate-900 dark:text-slate-100">
                  Saved Content
                </h1>
                <p className="text-slate-500 dark:text-slate-400 text-sm">
                  {totalCount === 0
                    ? 'Your bookmarks are empty'
                    : `${videoCount} video${videoCount !== 1 ? 's' : ''}`}
                </p>
              </div>
            </div>

            {/* Refresh button */}
            <motion.button
              whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
              onClick={() => fetchSavedContent(activeFilter)}
              disabled={isLoading}
              className="w-9 h-9 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-500 hover:text-cyan-500 hover:border-cyan-400/50 flex items-center justify-center transition-all disabled:opacity-50"
              title="Refresh"
            >
              <RefreshCw className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`} />
            </motion.button>
          </div>
        </motion.div>

        {/* ── Filter tabs ── */}
        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mt-8 mb-6"
        >
          <div className="flex gap-2 bg-white dark:bg-slate-800/50 backdrop-blur-xl p-1.5 rounded-xl border border-slate-200/60 dark:border-slate-700/50 shadow-sm inline-flex">
            {TABS.map((tab) => (
              <motion.button
                key={tab.key}
                onClick={() => fetchSavedContent(tab.key)}
                whileTap={{ scale: 0.96 }}
                className={`relative px-5 py-2.5 rounded-lg font-medium transition-all flex items-center gap-2 text-sm ${
                  activeFilter === tab.key
                    ? 'text-cyan-700 dark:text-cyan-400'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
              >
                {activeFilter === tab.key && (
                  <motion.div
                    layoutId="activeTab"
                    className="absolute inset-0 bg-gradient-to-r from-cyan-50 to-purple-50 dark:from-cyan-500/20 dark:to-purple-500/20 rounded-lg border border-cyan-200/60 dark:border-cyan-500/30"
                    transition={{ type: 'spring', bounce: 0.2, duration: 0.6 }}
                  />
                )}
                <span className="relative flex items-center gap-2">
                  <tab.icon className="w-4 h-4" />
                  {tab.label}
                  <span className={`text-xs rounded-full px-1.5 py-0.5 font-semibold ${
                    activeFilter === tab.key
                      ? 'bg-cyan-500/20 text-cyan-600 dark:text-cyan-400'
                      : 'bg-slate-100 dark:bg-slate-700 text-slate-500'
                  }`}>
                    {tab.count}
                  </span>
                </span>
              </motion.button>
            ))}
          </div>
        </motion.div>

        {/* ── Loading skeleton ── */}
        {isLoading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {Array.from({ length: 6 }).map((_, i) => (
              <motion.div
                key={i}
                initial={{ opacity: 0 }} animate={{ opacity: 1 }}
                transition={{ delay: i * 0.04 }}
                className="bg-white dark:bg-slate-800/50 border border-slate-200/60 dark:border-slate-700/50 rounded-2xl p-6 space-y-4"
              >
                <div className="flex items-start justify-between">
                  <div className="w-12 h-12 rounded-xl bg-slate-200 dark:bg-slate-700 animate-pulse" />
                  <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-700/50 animate-pulse" />
                </div>
                <div className="space-y-2">
                  <div className="h-4 w-3/4 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
                  <div className="h-3 w-full bg-slate-100 dark:bg-slate-700/50 rounded animate-pulse" />
                  <div className="h-3 w-4/5 bg-slate-100 dark:bg-slate-700/50 rounded animate-pulse" />
                </div>
                <div className="h-10 w-full rounded-lg bg-slate-200 dark:bg-slate-700 animate-pulse" />
              </motion.div>
            ))}
          </div>
        ) : (
          /* ── Content grid ── */
          <AnimatePresence mode="wait">
            {filteredItems.length === 0 ? (
              <motion.div
                key="empty"
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="flex flex-col items-center justify-center py-24 text-center"
              >
                <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-slate-100 to-slate-50 dark:from-slate-800/50 dark:to-slate-800/30 flex items-center justify-center mb-4">
                  <SearchX className="w-10 h-10 text-slate-400 dark:text-slate-500" />
                </div>
                <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-2">
                  {activeFilter === 'all'
                    ? 'Nothing saved yet'
                    : `No ${activeFilter === 'video' ? 'videos' : 'summaries'} saved`}
                </h3>
                <p className="text-slate-500 dark:text-slate-400 text-sm max-w-xs">
                  {activeFilter === 'video'
                    ? 'Save a video recommendation to watch it later.'
                    : activeFilter === 'summary'
                    ? 'Save a summary from any PDF to revisit it here.'
                    : 'Bookmark summaries and videos to find them here.'}
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="content"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5"
              >
                {filteredItems.map((item, index) => (
                  <SavedCard
                    key={item.id}
                    item={item}
                    index={index}
                    isUnsaving={isUnsaving}
                    onRemove={handleRemove}
                    onView={setSelectedItem}
                  />
                ))}
              </motion.div>
            )}
          </AnimatePresence>
        )}

        {/* ── Detail modal ── */}
        <AnimatePresence>
          {selectedItem && (
            <DetailModal
              item={selectedItem}
              onClose={() => setSelectedItem(null)}
            />
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// SavedCard
// ─────────────────────────────────────────────────────────────────────────────
function SavedCard({
  item, index, isUnsaving, onRemove, onView,
}: {
  item: SavedContentItem;
  index: number;
  isUnsaving: boolean;
  onRemove: (item: SavedContentItem) => void;
  onView: (item: SavedContentItem) => void;
}) {
  const isVideo   = item.content_type === 'video';
  const videoD    = !isVideo ? null : item.content_detail as VideoDetail | null;
  const summaryD  = isVideo  ? null : item.content_detail as SummaryDetail | null;

  const savedDate = new Date(item.saved_at).toLocaleDateString('en-US', {
    month: 'short', day: 'numeric', year: 'numeric',
  });

  const title =
    isVideo
      ? (videoD?.title ?? `Video #${item.content_id}`)
      : (summaryD ? summaryD.content.slice(0, 60) + '…' : `Summary #${item.content_id}`);

  const description =
    isVideo ? videoD?.related_topic : summaryD?.content?.slice(0, 120);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ delay: index * 0.05 }}
      whileHover={{ y: -4 }}
      className="group bg-white dark:bg-slate-800/50 backdrop-blur-xl rounded-2xl p-6 border border-slate-200/60 dark:border-slate-700/50 shadow-sm hover:shadow-lg transition-all duration-300"
    >
      {/* Top row */}
      <div className="flex items-start justify-between mb-4">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
          isVideo
            ? 'bg-cyan-100 dark:bg-cyan-500/20 text-cyan-600 dark:text-cyan-400'
            : 'bg-purple-100 dark:bg-purple-500/20 text-purple-600 dark:text-purple-400'
        }`}>
          {isVideo ? <Video className="w-6 h-6" /> : <BookOpen className="w-6 h-6" />}
        </div>

        {/* Type badge */}
        <span className={`text-[10px] font-bold uppercase tracking-widest px-2 py-1 rounded-full ${
          isVideo
            ? 'bg-cyan-50 dark:bg-cyan-500/10 text-cyan-600 dark:text-cyan-400'
            : 'bg-purple-50 dark:bg-purple-500/10 text-purple-600 dark:text-purple-400'
        }`}>
          {isVideo ? 'Video' : 'Summary'}
        </span>
      </div>

      {/* Title */}
      <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100 mb-1.5 line-clamp-2">
        {title}
      </h3>

      {/* Description */}
      {description && (
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-3 line-clamp-2">
          {description}
        </p>
      )}

      {/* Date */}
      <div className="flex items-center gap-1.5 text-xs text-slate-400 mb-4">
        <Clock className="w-3.5 h-3.5" />
        Saved {savedDate}
      </div>

      {/* Action buttons */}
      <div className="flex gap-2">
        {/* View / open */}
        {isVideo && videoD ? (
          <a
            href={videoD.link}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 py-2.5 rounded-lg font-medium flex items-center justify-center gap-2 text-sm bg-gradient-to-r from-cyan-500 to-purple-500 text-white shadow-md hover:shadow-lg hover:opacity-90 transition-all"
          >
            <ExternalLink className="w-4 h-4" />
            Watch
          </a>
        ) : (
          <motion.button
            whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
            onClick={() => onView(item)}
            className="flex-1 py-2.5 rounded-lg font-medium flex items-center justify-center gap-2 text-sm bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-md hover:shadow-lg hover:opacity-90 transition-all"
          >
            <FileText className="w-4 h-4" />
            Read
          </motion.button>
        )}

        {/* Remove */}
        <motion.button
          whileHover={{ scale: 1.08 }} whileTap={{ scale: 0.92 }}
          onClick={() => onRemove(item)}
          disabled={isUnsaving}
          title="Remove from saved"
          className="w-10 h-10 rounded-lg bg-red-50 dark:bg-red-500/10 text-red-400 hover:bg-red-100 dark:hover:bg-red-500/20 hover:text-red-500 flex items-center justify-center transition-colors disabled:opacity-50 flex-shrink-0"
        >
          {isUnsaving
            ? <Loader2 className="w-4 h-4 animate-spin" />
            : <Trash2 className="w-4 h-4" />}
        </motion.button>
      </div>
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// DetailModal — shows summary full content
// ─────────────────────────────────────────────────────────────────────────────
function DetailModal({
  item, onClose,
}: {
  item: SavedContentItem;
  onClose: () => void;
}) {
  const summaryD = item.content_detail as SummaryDetail | null;
  const isVideo  = item.content_type === 'video';

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[80vh] overflow-hidden flex flex-col"
      >
        {/* Header */}
        <div className="p-6 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${
              isVideo
                ? 'bg-cyan-100 dark:bg-cyan-500/20 text-cyan-500'
                : 'bg-purple-100 dark:bg-purple-500/20 text-purple-500'
            }`}>
              {isVideo ? <Video className="w-4 h-4" /> : <BookOpen className="w-4 h-4" />}
            </div>
            <div>
              <p className="text-xs text-slate-400 uppercase tracking-widest font-semibold">
                {isVideo ? 'Video' : 'Summary'}
              </p>
              <p className="text-xs text-slate-400">
                Saved {new Date(item.saved_at).toLocaleDateString()}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 flex items-center justify-center transition-colors"
          >
            <X className="w-4 h-4 text-slate-500 dark:text-slate-400" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1">
          {!item.content_detail ? (
            <p className="text-slate-400 italic text-sm">
              Original content is no longer available.
            </p>
          ) : isVideo ? (
            /* Video detail */
            (() => {
              const vd = item.content_detail as VideoDetail;
              return (
                <div className="space-y-3">
                  <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                    {vd.title}
                  </h2>
                  <p className="text-sm text-slate-500">{vd.related_topic}</p>
                  <a
                    href={vd.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 mt-2 px-4 py-2.5 bg-gradient-to-r from-cyan-500 to-purple-500 text-white rounded-lg text-sm font-medium shadow-md hover:opacity-90 transition-opacity"
                  >
                    <ExternalLink className="w-4 h-4" /> Open Video
                  </a>
                </div>
              );
            })()
          ) : (
            /* Summary detail */
            <div className="prose dark:prose-invert max-w-none">
              <p className="text-slate-700 dark:text-slate-300 whitespace-pre-wrap leading-relaxed text-sm">
                {summaryD?.content ?? 'No content available.'}
              </p>
              {summaryD?.pdf_id && (
                <p className="mt-4 text-xs text-slate-400 flex items-center gap-1">
                  <BookOpen className="w-3.5 h-3.5" />
                  From PDF #{summaryD.pdf_id}
                </p>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}