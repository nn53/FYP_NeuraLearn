import { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Play, Clock, BookOpen, Loader2, Sparkles,
  Send, X, History, ExternalLink, Bot,
  RotateCcw, Youtube, Search,
} from 'lucide-react';
import { toast } from 'sonner';
import SaveButton from './ui/SaveButton';
import { useVideoRecommendationStore } from '../../store/videoRecommendationStore';
import type { VideoRecommendation } from '../../types/videoRecommendation';
import { logActivity } from '../hooks/useStudySession';

const FALLBACK_THUMBS = [
  'https://images.unsplash.com/photo-1635070041078-e363dbe005cb?w=400',
  'https://images.unsplash.com/photo-1509228627152-72ae9ae6848d?w=400',
  'https://images.unsplash.com/photo-1677442136019-21780ecad995?w=400',
  'https://images.unsplash.com/photo-1576086213369-97a306d36557?w=400',
  'https://images.unsplash.com/photo-1532094349884-543bc11b234d?w=400',
  'https://images.unsplash.com/photo-1518432031352-d6fc5c10da5a?w=400',
];

// ─────────────────────────────────────────────────────────────────────────────
// AI / YouTube Recommendation card
// ─────────────────────────────────────────────────────────────────────────────
function AIVideoCard({ video, index }: { video: VideoRecommendation; index: number }) {
  const thumb = video.thumbnail_url || FALLBACK_THUMBS[index % FALLBACK_THUMBS.length];

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      transition={{ delay: index * 0.06 }}
      whileHover={{ y: -4, boxShadow: '0 16px 40px rgba(0,0,0,0.10)' }}
      className="bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 rounded-2xl overflow-hidden shadow-sm flex flex-col"
    >
      {/* Thumbnail */}
      <div className="relative aspect-video overflow-hidden bg-slate-100 dark:bg-slate-700 group">
        <img
          src={thumb} alt={video.title}
          className="w-full h-full object-cover transition-transform group-hover:scale-105 duration-500"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
        <button
          type="button"
          onClick={() => {
            logActivity({ activity_type: 'video_watch', content_title: video.title, duration_secs: 0 });
            window.open(video.link, '_blank');
          }}
          className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
        >
          <div className="w-14 h-14 bg-red-600/90 rounded-full flex items-center justify-center shadow-xl">
            <Play className="w-6 h-6 text-white ml-1" />
          </div>
        </button>
        {/* Source badge */}
        <div className="absolute top-2 left-2">
          {video.source === 'youtube' ? (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-red-600 text-white">
              <Youtube className="w-2.5 h-2.5" /> YouTube
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-600 text-white">
              <Sparkles className="w-2.5 h-2.5" /> AI Pick
            </span>
          )}
        </div>
      </div>

      <div className="p-4 flex flex-col flex-1">
        <h3 className="text-slate-900 dark:text-slate-100 font-semibold mb-1 line-clamp-2 text-sm">
          {video.title}
        </h3>

        {video.channel_name && (
          <p className="text-slate-500 dark:text-slate-400 text-xs mb-1 flex items-center gap-1">
            <Youtube className="w-3 h-3 flex-shrink-0 text-red-500" />
            {video.channel_name}
          </p>
        )}

        {video.description && (
          <p className="text-slate-500 dark:text-slate-400 text-xs line-clamp-2 mb-3 flex-1">
            {video.description}
          </p>
        )}

        {video.reason && (
          <p className="text-xs text-purple-600 dark:text-purple-400 italic mb-3 line-clamp-1">
            {video.reason}
          </p>
        )}

        <div className="flex items-center gap-2 pt-3 border-t border-slate-100 dark:border-slate-700/50 mt-auto">
          <button
            type="button"
            onClick={() => {
              logActivity({ activity_type: 'video_watch', content_title: video.title, duration_secs: 0 });
              window.open(video.link, '_blank');
            }}
            className="flex-1 flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold bg-gradient-to-r from-red-500 to-pink-500 text-white hover:opacity-90 transition-opacity shadow-sm"
          >
            <Play className="w-3.5 h-3.5" /> Watch
          </button>
          <button
            type="button"
            onClick={() => window.open(video.link, '_blank')}
            className="w-8 h-8 flex items-center justify-center rounded-lg bg-slate-100 dark:bg-slate-700/50 text-slate-500 hover:text-red-500 transition-colors"
          >
            <ExternalLink className="w-3.5 h-3.5" />
          </button>
          <div onClick={(e) => e.stopPropagation()}>
            <SaveButton content_type="video" content_id={video.id} size="sm" showLabel={false} />
          </div>
        </div>

        <p className="text-[10px] text-slate-400 mt-2 flex items-center gap-1">
          <Clock className="w-3 h-3" />
          {new Date(video.created_at).toLocaleDateString('en-US', {
            month: 'short', day: 'numeric', year: 'numeric',
          })}
        </p>
      </div>
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// AI Query Panel
// ─────────────────────────────────────────────────────────────────────────────
function AIQueryPanel({ onClose }: { onClose: () => void }) {
  const {
    getAIRecommendations, getSuggestedQueries,
    aiResults, suggestedQueries,
    isRecommending, isSuggesting,
    clearAIResults,
  } = useVideoRecommendationStore();

  const [query,      setQuery]      = useState('');
  const [maxResults, setMaxResults] = useState(5);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Auto-load Gemini suggestions when modal opens
  useEffect(() => {
    getSuggestedQueries();
    const t = setTimeout(() => inputRef.current?.focus(), 150);
    return () => { clearTimeout(t); clearAIResults(); };
  }, [getSuggestedQueries, clearAIResults]);

  const handleSubmit = async (overrideQuery?: string) => {
    const q = (overrideQuery ?? query).trim();
    if (!q) {
      toast.error('Please enter a question');
      inputRef.current?.focus();
      return;
    }
    if (!overrideQuery) setQuery(q);
    try {
      await getAIRecommendations({ query: q, max_results: maxResults });
    } catch {
      toast.error('Search failed. Check your connection and try again.');
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); handleSubmit(); }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.93, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.93, y: 16 }}
        transition={{ type: 'spring', stiffness: 340, damping: 28 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="p-6 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between sticky top-0 bg-white dark:bg-slate-800 z-10 rounded-t-2xl">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-red-500 to-pink-500 flex items-center justify-center shadow-md">
              <Youtube className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                Find Learning Videos
              </h2>
            </div>
          </div>
          <motion.button
            type="button" whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-700 flex items-center justify-center"
          >
            <X className="w-4 h-4 text-slate-500" />
          </motion.button>
        </div>

        <div className="p-6 space-y-5">

          {/* Suggested queries */}
          <div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400 mb-2">
              Suggested searches
            </p>
            {isSuggesting ? (
              <div className="flex items-center gap-2 text-xs text-slate-400">
                <Loader2 className="w-3.5 h-3.5 animate-spin" /> Generating suggestions…
              </div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {suggestedQueries.map((q, i) => (
                  <motion.button
                    key={i}
                    type="button"
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.07 }}
                    whileHover={{ scale: 1.03 }}
                    whileTap={{ scale: 0.97 }}
                    onClick={() => handleSubmit(q)}
                    className="px-3 py-1.5 rounded-lg text-xs font-medium bg-purple-50 dark:bg-purple-500/10 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-500/20 hover:bg-purple-100 dark:hover:bg-purple-500/20 transition-colors"
                  >
                    {q}
                  </motion.button>
                ))}
              </div>
            )}
          </div>

          {/* Manual query */}
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
              Or search yourself
            </label>
            <textarea
              ref={inputRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="e.g. recursion explained, binary search tree…"
              rows={2}
              className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-300 dark:border-slate-600/50 rounded-xl px-4 py-3 text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-red-500/50 resize-none text-sm transition-all"
            />
            <p className="text-xs text-slate-400 mt-1">Enter to search · Shift+Enter for new line</p>
          </div>

          {/* Max results + submit row */}
          <div className="flex items-center gap-3">
            <select
              value={maxResults}
              onChange={(e) => setMaxResults(Number(e.target.value))}
              className="px-3 py-2 bg-slate-50 dark:bg-slate-900/50 border border-slate-300 dark:border-slate-600/50 rounded-lg text-slate-800 dark:text-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-red-500/40"
            >
              {[3, 5, 8, 10].map(n => (
                <option key={n} value={n}>{n} videos</option>
              ))}
            </select>

            <motion.button
              type="button"
              whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }}
              onClick={() => handleSubmit()}
              disabled={isRecommending || !query.trim()}
              className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-red-500 to-pink-500 text-white font-semibold flex items-center justify-center gap-2 shadow-md disabled:opacity-60 disabled:cursor-not-allowed transition-all text-sm"
            >
              {isRecommending
                ? <><Loader2 className="w-4 h-4 animate-spin" /> Searching YouTube…</>
                : <><Search className="w-4 h-4" /> Search YouTube</>}
            </motion.button>
          </div>

          {/* Results */}
          <AnimatePresence>
            {aiResults.length > 0 && (
              <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                <div className="flex items-center justify-between mb-3">
                  <p className="text-sm font-semibold text-slate-700 dark:text-slate-300 flex items-center gap-2">
                    <Youtube className="w-4 h-4 text-red-500" />
                    {aiResults.length} videos found
                  </p>
                  <button
                    type="button" onClick={clearAIResults}
                    className="text-xs text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 flex items-center gap-1"
                  >
                    <RotateCcw className="w-3 h-3" /> Clear
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-3">
                  {aiResults.map((video, i) => (
                    <AIVideoCard key={video.id} video={video} index={i} />
                  ))}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </motion.div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main component
// ─────────────────────────────────────────────────────────────────────────────
export default function VideoRecommendations() {
  const {
    adminVideos, aiVideos,
    isLoadingAdmin, isLoadingAI,
    error, fetchStudentVideos, fetchMyAIHistory, clearError,
  } = useVideoRecommendationStore();

  const [activeTab,   setActiveTab]   = useState<'library' | 'ai-history'>('library');
  const [showAIPanel, setShowAIPanel] = useState(false);

  useEffect(() => {
    fetchStudentVideos();
    fetchMyAIHistory();
  }, [fetchStudentVideos, fetchMyAIHistory]);

  useEffect(() => {
    if (error) { toast.error(error); clearError(); }
  }, [error, clearError]);

  const isCurrentlyLoading = activeTab === 'library' ? isLoadingAdmin : isLoadingAI;

  return (
    <div className="p-8">

      {/* Header */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-8">
        <div className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-slate-900 dark:text-slate-100 mb-2">Video Recommendations</h1>
            <p className="text-slate-500 dark:text-slate-400">
              Personalized learning videos powered by Gemini + YouTube
            </p>
          </div>
          <motion.button
            type="button"
            whileHover={{ scale: 1.03, boxShadow: '0 8px 24px rgba(239,68,68,0.28)' }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setShowAIPanel(true)}
            className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-red-500 to-pink-500 text-white rounded-xl font-semibold shadow-md text-sm"
          >
            <Youtube className="w-4 h-4" /> Find Videos
          </motion.button>
        </div>
      </motion.div>

      {/* Tab switcher */}
      <div className="flex items-center gap-2 mb-6">
        {[
          { key: 'library'    as const, label: 'Video Library', icon: BookOpen, count: adminVideos.length },
          { key: 'ai-history' as const, label: 'My AI Picks',   icon: History,  count: aiVideos.length   },
        ].map(tab => (
          <motion.button
            key={tab.key} type="button" whileTap={{ scale: 0.96 }}
            onClick={() => setActiveTab(tab.key)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium transition-all border ${
              activeTab === tab.key
                ? 'bg-cyan-500 text-white border-cyan-500 shadow-md'
                : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700/50'
            }`}
          >
            <tab.icon className="w-4 h-4" />
            {tab.label}
            <span className={`text-xs rounded-full px-1.5 py-0.5 font-bold ${
              activeTab === tab.key ? 'bg-white/20 text-white' : 'bg-slate-100 dark:bg-slate-700 text-slate-500'
            }`}>
              {tab.count}
            </span>
          </motion.button>
        ))}
      </div>

      {/* Spinner */}
      {isCurrentlyLoading && (
        <div className="flex justify-center py-16">
          <Loader2 className="w-8 h-8 text-cyan-500 animate-spin" />
        </div>
      )}

      {/* Empty state */}
      {!isCurrentlyLoading && (
        activeTab === 'library' ? adminVideos.length === 0 : aiVideos.length === 0
      ) && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
          className="flex flex-col items-center justify-center py-24 text-center"
        >
          <div className="w-20 h-20 rounded-2xl bg-slate-100 dark:bg-slate-800/50 flex items-center justify-center mb-4">
            {activeTab === 'ai-history'
              ? <Bot className="w-10 h-10 text-slate-400" />
              : <BookOpen className="w-16 h-16 text-slate-300 dark:text-slate-600" />}
          </div>
          <h3 className="text-lg font-semibold text-slate-700 dark:text-slate-300 mb-2">
            {activeTab === 'ai-history' ? 'No AI recommendations yet' : 'No videos available yet'}
          </h3>
          <p className="text-slate-400 text-sm max-w-xs mb-5">
            {activeTab === 'ai-history'
              ? 'Hit "Find Videos" to get YouTube recommendations.'
              : 'Check back after your admin uploads content.'}
          </p>
          {activeTab === 'ai-history' && (
            <motion.button
              type="button" whileHover={{ scale: 1.04 }} whileTap={{ scale: 0.96 }}
              onClick={() => setShowAIPanel(true)}
              className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-red-500 to-pink-500 text-white rounded-xl font-semibold shadow-md text-sm"
            >
              <Youtube className="w-4 h-4" /> Find Videos Now
            </motion.button>
          )}
        </motion.div>
      )}

      {/* Library grid */}
      {!isCurrentlyLoading && activeTab === 'library' && adminVideos.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {adminVideos.map((video, index) => (
            <motion.div
              key={video.id}
              initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.1 + index * 0.07 }}
              whileHover={{ y: -5, boxShadow: '0 16px 40px rgba(0,0,0,0.12)' }}
              className="bg-white dark:bg-slate-800/50 border border-slate-200 dark:border-slate-700/50 rounded-2xl overflow-hidden group cursor-pointer shadow-sm transition-all"
              onClick={() => {
                if (video.link) {
                  logActivity({ activity_type: 'video_watch', content_title: video.title, duration_secs: 0 });
                  window.open(video.link, '_blank');
                }
              }}
            >
              <div className="relative aspect-video overflow-hidden bg-slate-100 dark:bg-slate-700">
                <img
                  src={FALLBACK_THUMBS[index % FALLBACK_THUMBS.length]}
                  alt={video.title}
                  className="w-full h-full object-cover transition-transform group-hover:scale-110 duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent" />
                {video.link && (
                  <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="w-14 h-14 bg-cyan-500/90 rounded-full flex items-center justify-center shadow-xl">
                      <Play className="w-7 h-7 text-white ml-1" />
                    </div>
                  </div>
                )}
              </div>
              <div className="p-4">
                <h3 className="text-slate-900 dark:text-slate-100 font-semibold mb-1 line-clamp-2 text-sm">
                  {video.title}
                </h3>
                {video.related_topic && (
                  <p className="text-xs text-cyan-600 dark:text-cyan-400 mb-2">{video.related_topic}</p>
                )}
                {video.description && (
                  <p className="text-slate-500 dark:text-slate-400 text-xs line-clamp-2 mb-3">
                    {video.description}
                  </p>
                )}
                <div className="flex items-center justify-between">
                  <p className="text-xs text-slate-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {new Date(video.created_at).toLocaleDateString('en-US', {
                      month: 'short', day: 'numeric', year: 'numeric',
                    })}
                  </p>
                  <div onClick={(e) => e.stopPropagation()}>
                    <SaveButton content_type="video" content_id={video.id} size="sm" showLabel={false} />
                  </div>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* AI history grid */}
      {!isCurrentlyLoading && activeTab === 'ai-history' && aiVideos.length > 0 && (
        <AnimatePresence mode="popLayout">
          <motion.div layout className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {aiVideos.map((video, index) => (
              <AIVideoCard key={video.id} video={video} index={index} />
            ))}
          </motion.div>
        </AnimatePresence>
      )}

      {/* Modal */}
      <AnimatePresence>
        {showAIPanel && <AIQueryPanel onClose={() => setShowAIPanel(false)} />}
      </AnimatePresence>
    </div>
  );
}