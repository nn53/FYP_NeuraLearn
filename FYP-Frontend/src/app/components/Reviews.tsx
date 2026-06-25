// src/app/components/Reviews.tsx
import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  Star, Send, CheckCircle, MessageSquare,
  X, Trash2, Loader2, Edit2,
} from 'lucide-react';
import { toast } from 'sonner';
import { useReviewStore } from '../../store/reviewStore';
import type { ReviewCategory } from '../../types/review';

// ── Category options ──────────────────────────────────────────────────────────
const CATEGORIES: { value: ReviewCategory; label: string }[] = [
  { value: 'platform',  label: 'Platform Experience' },
  { value: 'content',   label: 'Study Content'       },
  { value: 'ai',        label: 'AI Features'         },
  { value: 'quizzes',   label: 'Quizzes'             },
  { value: 'interface', label: 'User Interface'      },
  { value: 'other',     label: 'Other'               },
];

const RATING_LABELS: Record<number, string> = {
  1: 'Poor', 2: 'Fair', 3: 'Good', 4: 'Great!', 5: 'Excellent!',
};

// ─────────────────────────────────────────────────────────────────────────────
export default function Reviews({ user }: { user?: any }) {
  const {
    myReviews,
    isLoadingMy,
    isSubmitting,
    error,
    fetchMyReviews,
    submitReview,
    updateReview,
    deleteReview,
    clearError,
  } = useReviewStore();

  const [showModal,   setShowModal]   = useState(false);
  const [editId,      setEditId]      = useState<number | null>(null);
  const [rating,      setRating]      = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [category,    setCategory]    = useState<ReviewCategory>('platform');
  const [feedback,    setFeedback]    = useState('');
  const [submitted,   setSubmitted]   = useState(false);

  // ── Boot ──────────────────────────────────────────────────────
  useEffect(() => {
    fetchMyReviews();
  }, [fetchMyReviews]);

  // ── Error toast ───────────────────────────────────────────────
  useEffect(() => {
    if (error) { toast.error(error); clearError(); }
  }, [error, clearError]);

  // ── Open modal fresh / for edit ───────────────────────────────
  const openCreate = () => {
    setEditId(null);
    setRating(0);
    setCategory('platform');
    setFeedback('');
    setSubmitted(false);
    setShowModal(true);
  };

  const openEdit = (review: typeof myReviews[number]) => {
    setEditId(review.id);
    setRating(review.rating);
    setCategory(review.category);
    setFeedback(review.feedback);
    setSubmitted(false);
    setShowModal(true);
  };

  const closeModal = () => {
    if (isSubmitting) return;
    setShowModal(false);
    setTimeout(() => {
      setEditId(null);
      setRating(0);
      setFeedback('');
      setSubmitted(false);
    }, 300);
  };

  // ── Submit / update ───────────────────────────────────────────
  const handleSubmit = async () => {
    if (rating === 0)           { toast.error('Please select a rating');          return; }
    if (feedback.trim().length < 10) { toast.error('Feedback must be at least 10 characters'); return; }

    const payload = { rating, category, feedback: feedback.trim() };

    if (editId) {
      try {
        await updateReview(editId, payload);
        toast.success('Review updated!');
        setSubmitted(true);
        setTimeout(closeModal, 1800);
      } catch { /* error toast already shown */ }
    } else {
      const result = await submitReview(payload);
      if (result) {
        toast.success('Thank you for your review!');
        setSubmitted(true);
        setTimeout(closeModal, 1800);
      }
    }
  };

  // ── Delete ────────────────────────────────────────────────────
  const handleDelete = async (id: number) => {
    try {
      await deleteReview(id);
      toast.success('Review deleted');
    } catch { /* error toast shown */ }
  };

  // ── UI ────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-slate-50/50 dark:bg-slate-950">
      <div className="p-6 md:p-8 lg:p-10 max-w-[1200px] mx-auto">

        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div>
              <h1 className="text-3xl font-semibold text-slate-900 dark:text-slate-100 mb-2">
                Reviews & Feedback
              </h1>
              <p className="text-slate-600 dark:text-slate-400">
                Share your learning experience · Your identity stays private
              </p>
            </div>
            <motion.button
              whileHover={{ scale: 1.02, boxShadow: '0 8px 24px rgba(6,182,212,0.28)' }}
              whileTap={{ scale: 0.97 }}
              onClick={openCreate}
              className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-purple-500 text-white rounded-xl shadow-lg flex items-center gap-2 font-medium"
            >
              <Star className="w-5 h-5" />
              Write a Review
            </motion.button>
          </div>
        </motion.div>

        {/* Anonymous badge */}
        <motion.div
          initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className="mb-6 flex items-center gap-2 px-4 py-3 bg-cyan-50 dark:bg-cyan-900/20 border border-cyan-200 dark:border-cyan-800 rounded-xl text-sm text-cyan-700 dark:text-cyan-400"
        >
          <span className="text-base">🔒</span>
          Your name and identity are never shown to admins. Reviews are completely anonymous.
        </motion.div>

        {/* Loading */}
        {isLoadingMy ? (
          <div className="flex items-center justify-center py-20 gap-3 text-slate-400">
            <Loader2 className="w-6 h-6 animate-spin text-cyan-500" />
            <span className="text-sm">Loading your reviews…</span>
          </div>
        ) : myReviews.length === 0 ? (
          /* Empty state */
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}
            className="bg-white dark:bg-slate-800/50 rounded-2xl p-12 text-center border border-slate-200/60 dark:border-slate-700/50"
          >
            <MessageSquare className="w-16 h-16 mx-auto mb-4 text-slate-300 dark:text-slate-600" />
            <h3 className="text-xl font-semibold text-slate-900 dark:text-slate-100 mb-2">
              No reviews yet
            </h3>
            <p className="text-slate-600 dark:text-slate-400 mb-6">
              Share your experience with NeuraLearn
            </p>
            <motion.button
              whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
              onClick={openCreate}
              className="px-6 py-3 bg-gradient-to-r from-cyan-500 to-purple-500 text-white rounded-xl shadow-lg inline-flex items-center gap-2"
            >
              <Star className="w-5 h-5" />
              Write Your First Review
            </motion.button>
          </motion.div>
        ) : (
          /* Review cards */
          <div className="space-y-4">
            {myReviews.map((review, index) => (
              <motion.div
                key={review.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: index * 0.08 }}
                className="bg-white dark:bg-slate-800/50 rounded-2xl p-6 border border-slate-200/60 dark:border-slate-700/50 shadow-sm hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between mb-4 flex-wrap gap-3">
                  <div className="flex items-center gap-3">
                    {/* Stars */}
                    <div className="flex items-center gap-1">
                      {[1, 2, 3, 4, 5].map(star => (
                        <Star key={star} className={`w-5 h-5 ${
                          star <= review.rating
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300 dark:text-slate-600'
                        }`} />
                      ))}
                    </div>
                    {/* Category badge */}
                    <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-slate-100 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300 capitalize">
                      {CATEGORIES.find(c => c.value === review.category)?.label ?? review.category}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Approval status */}
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      review.is_approved
                        ? 'bg-green-100 dark:bg-green-500/20 text-green-700 dark:text-green-400'
                        : 'bg-amber-100 dark:bg-amber-500/20 text-amber-700 dark:text-amber-400'
                    }`}>
                      {review.is_approved ? '✓ Approved' : '⏳ Pending'}
                    </span>

                    {/* Edit */}
                    <motion.button
                      whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                      onClick={() => openEdit(review)}
                      className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-slate-700/50 text-slate-500 hover:text-cyan-500 hover:bg-cyan-50 dark:hover:bg-cyan-500/10 flex items-center justify-center transition-colors"
                      title="Edit review"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </motion.button>

                    {/* Delete */}
                    <motion.button
                      whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}
                      onClick={() => handleDelete(review.id)}
                      className="w-8 h-8 rounded-lg bg-red-50 dark:bg-red-500/10 text-red-400 hover:bg-red-100 dark:hover:bg-red-500/20 flex items-center justify-center transition-colors"
                      title="Delete review"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </motion.button>
                  </div>
                </div>

                <p className="text-slate-700 dark:text-slate-300 mb-3 leading-relaxed">
                  {review.feedback}
                </p>
                <p className="text-xs text-slate-400">
                  Submitted {new Date(review.created_at).toLocaleDateString('en-US', {
                    month: 'long', day: 'numeric', year: 'numeric',
                  })}
                  {review.updated_at !== review.created_at && (
                    <span className="ml-2 text-slate-400">
                      · Edited {new Date(review.updated_at).toLocaleDateString('en-US', {
                        month: 'short', day: 'numeric',
                      })}
                    </span>
                  )}
                </p>
              </motion.div>
            ))}
          </div>
        )}

        {/* ── Review Modal ── */}
        <AnimatePresence>
          {showModal && (
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
              onClick={closeModal}
            >
              <motion.div
                initial={{ opacity: 0, scale: 0.95, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ type: 'spring', stiffness: 340, damping: 28 }}
                onClick={e => e.stopPropagation()}
                className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto"
              >
                {submitted ? (
                  /* Success state — kept exactly as original */
                  <div className="p-12 text-center relative overflow-hidden">
                    {[...Array(12)].map((_, i) => (
                      <motion.div
                        key={i}
                        initial={{ opacity: 0, scale: 0, x: 0, y: 0 }}
                        animate={{
                          opacity: [0, 1, 0], scale: [0, 1, 0.5],
                          x: Math.cos((i / 12) * Math.PI * 2) * 150,
                          y: Math.sin((i / 12) * Math.PI * 2) * 150,
                        }}
                        transition={{ duration: 1.5, delay: i * 0.05 }}
                        className="absolute top-1/2 left-1/2 w-3 h-3 rounded-full bg-gradient-to-br from-amber-400 to-orange-500"
                      />
                    ))}
                    <motion.div
                      initial={{ scale: 0, rotate: -180 }}
                      animate={{ scale: 1, rotate: 0 }}
                      transition={{ type: 'spring', stiffness: 200, damping: 15, delay: 0.2 }}
                    >
                      <motion.div
                        animate={{ scale: [1, 1.05] }}
                        transition={{ repeat: Infinity, duration: 1, repeatType: 'reverse', type: 'tween' }}
                        className="w-20 h-20 rounded-full bg-gradient-to-br from-green-500 to-emerald-500 mx-auto mb-6 flex items-center justify-center shadow-lg shadow-green-500/50"
                      >
                        <CheckCircle className="w-12 h-12 text-white" />
                      </motion.div>
                    </motion.div>
                    <h3 className="text-2xl font-bold text-slate-900 dark:text-slate-100 mb-2">
                      {editId ? 'Review Updated!' : 'Review Submitted!'}
                    </h3>
                    <p className="text-slate-600 dark:text-slate-400">
                      Thank you for your valuable feedback.
                    </p>
                  </div>
                ) : (
                  <>
                    {/* Modal header */}
                    <div className="p-6 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center shadow-md">
                          <Star className="w-6 h-6 text-white" />
                        </div>
                        <div>
                          <h2 className="text-xl font-semibold text-slate-900 dark:text-slate-100">
                            {editId ? 'Edit Review' : 'Write a Review'}
                          </h2>
                          <p className="text-xs text-slate-500 dark:text-slate-400">
                            🔒 Your identity is anonymous to admins
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={closeModal}
                        className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-200 dark:hover:bg-slate-600 flex items-center justify-center transition-colors"
                      >
                        <X className="w-4 h-4 text-slate-500" />
                      </button>
                    </div>

                    <div className="p-6 space-y-6">
                      {/* Category */}
                      <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                          Category
                        </label>
                        <div className="grid grid-cols-3 gap-2">
                          {CATEGORIES.map(cat => (
                            <motion.button
                              key={cat.value}
                              type="button"
                              whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.96 }}
                              onClick={() => setCategory(cat.value)}
                              className={`px-3 py-2 rounded-xl text-xs font-medium border-2 transition-all ${
                                category === cat.value
                                  ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-500/15 text-cyan-700 dark:text-cyan-400'
                                  : 'border-slate-200 dark:border-slate-600/50 bg-slate-50 dark:bg-slate-900/30 text-slate-500 dark:text-slate-400 hover:border-slate-300 dark:hover:border-slate-500'
                              }`}
                            >
                              {cat.label}
                            </motion.button>
                          ))}
                        </div>
                      </div>

                      {/* Star rating */}
                      <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-3">
                          How would you rate your experience?
                        </label>
                        <div className="flex items-center gap-2">
                          {[1, 2, 3, 4, 5].map(star => (
                            <motion.button
                              key={star}
                              type="button"
                              initial={{ opacity: 0, scale: 0, rotate: -180 }}
                              animate={{ opacity: 1, scale: 1, rotate: 0 }}
                              transition={{ delay: star * 0.07, type: 'spring', stiffness: 300, damping: 15 }}
                              whileHover={{ scale: 1.2, rotate: 10 }}
                              whileTap={{ scale: 0.85, rotate: 15 }}
                              onClick={() => setRating(star)}
                              onMouseEnter={() => setHoverRating(star)}
                              onMouseLeave={() => setHoverRating(0)}
                              className="focus:outline-none"
                            >
                              <motion.div
                                animate={star <= (hoverRating || rating)
                                  ? { scale: 1.1, rotate: 5 }
                                  : { scale: 1, rotate: 0 }}
                                transition={{ duration: 0.3, type: 'spring', stiffness: 300 }}
                              >
                                <Star className={`w-11 h-11 transition-all duration-200 ${
                                  star <= (hoverRating || rating)
                                    ? 'fill-amber-400 text-amber-400 drop-shadow-lg'
                                    : 'text-slate-300 dark:text-slate-600'
                                }`} />
                              </motion.div>
                            </motion.button>
                          ))}
                          {rating > 0 && (
                            <motion.span
                              key={rating}
                              initial={{ opacity: 0, x: -10 }}
                              animate={{ opacity: 1, x: 0 }}
                              className="ml-3 text-base font-semibold text-slate-700 dark:text-slate-300"
                            >
                              {RATING_LABELS[rating]}
                            </motion.span>
                          )}
                        </div>
                      </div>

                      {/* Feedback */}
                      <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                          Your Feedback
                        </label>
                        <textarea
                          value={feedback}
                          onChange={e => setFeedback(e.target.value)}
                          placeholder="Tell us about your experience with NeuraLearn…"
                          rows={5}
                          className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-300 dark:border-slate-600/50 rounded-xl px-4 py-3 text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-cyan-500/50 resize-none transition-all text-sm"
                        />
                        <p className={`text-xs mt-1 text-right ${
                          feedback.length < 10 && feedback.length > 0
                            ? 'text-red-400'
                            : 'text-slate-400'
                        }`}>
                          {feedback.length} chars {feedback.length < 10 ? `(${10 - feedback.length} more needed)` : '✓'}
                        </p>
                      </div>

                      {/* Submit */}
                      <motion.button
                        whileHover={{ scale: 1.02, boxShadow: '0 8px 24px rgba(6,182,212,0.28)' }}
                        whileTap={{ scale: 0.97 }}
                        onClick={handleSubmit}
                        disabled={isSubmitting}
                        className="w-full py-3.5 bg-gradient-to-r from-cyan-500 to-purple-500 text-white rounded-xl font-semibold shadow-lg flex items-center justify-center gap-2 disabled:opacity-60 disabled:cursor-not-allowed transition-all"
                      >
                        {isSubmitting
                          ? <><Loader2 className="w-5 h-5 animate-spin" /> Submitting…</>
                          : <><Send className="w-5 h-5" /> {editId ? 'Update Review' : 'Submit Review'}</>}
                      </motion.button>
                    </div>
                  </>
                )}
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}