import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  RotateCw, ChevronLeft, ChevronRight, Check, X, Layers,
  Plus, Sparkles, BookOpen, FileText, AlertCircle, Loader2,
} from 'lucide-react';
import { toast } from 'sonner';
import { useFlashcardStore } from '../../store/flashcardStore';
import { flashcardService, type IndexedPDF } from '../../services/flashcardService';
import { logActivity } from '../hooks/useStudySession';

const DECK_COLORS = ['cyan', 'purple', 'emerald', 'rose', 'blue', 'amber'] as const;
type DeckColor = typeof DECK_COLORS[number];
const deckColor = (i: number): DeckColor => DECK_COLORS[i % DECK_COLORS.length];

// ─── Generate Modal ───────────────────────────────────────────────────────────

interface GenerateModalProps { onClose: () => void }

function GenerateModal({ onClose }: GenerateModalProps) {
  const { generateFromTopic, generateFromPDF, isGenerating, generateError, resetErrors } =
    useFlashcardStore();

  const [mode, setMode]       = useState<'topic' | 'pdf'>('topic');
  const [topic, setTopic]     = useState('');
  const [numCards, setNumCards] = useState(10);
  const [title, setTitle]     = useState('');
  const [pdfTopic, setPdfTopic] = useState('');

  // PDF list
  const [pdfs, setPdfs]             = useState<IndexedPDF[]>([]);
  const [pdfsLoading, setPdfsLoading] = useState(false);

  // Store selected pdf as a plain object — no controlled select
  const [selectedPdf, setSelectedPdf] = useState<IndexedPDF | null>(null);

  const [fieldErr, setFieldErr] = useState('');

  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { resetErrors(); }, []);  // intentionally once on mount

  useEffect(() => {
    if (mode !== 'pdf') return;
    setPdfsLoading(true);
    flashcardService
      .getIndexedPDFs()
      .then((res) => {
        setPdfs(res.data);
        setSelectedPdf(res.data[0] ?? null); // auto-select first PDF
      })
      .catch(() => setPdfs([]))
      .finally(() => setPdfsLoading(false));
  }, [mode]);

  const handleGenerate = async () => {
    setFieldErr('');
    if (mode === 'topic' && !topic.trim()) {
      setFieldErr('Please enter a topic.');
      return;
    }
    if (mode === 'pdf' && !selectedPdf) {
      setFieldErr('Please select a PDF from the list.');
      return;
    }
    try {
      if (mode === 'topic') {
        await generateFromTopic({
          topic:      topic.trim(),
          card_count: numCards,
          title:      title.trim() || undefined,
        });
      } else {
        await generateFromPDF({
          pdf_id:     selectedPdf!.id,
          topic:      pdfTopic.trim() || undefined,
          card_count: numCards,
          title:      title.trim() || undefined,
        });
      }
      toast.success('Flashcard deck created!');
      onClose();
    } catch { /* error shown from store */ }
  };

  return (
    <motion.div
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
      className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <motion.div
        initial={{ opacity: 0, scale: 0.94, y: 24 }} animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94 }}
        transition={{ type: 'spring', stiffness: 340, damping: 28 }}
        onClick={(e) => e.stopPropagation()}
        className="bg-white dark:bg-slate-800 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
      >
        <div className="h-1 bg-gradient-to-r from-cyan-500 to-purple-500" />
        <div className="p-6">

          {/* Header */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-purple-500
                flex items-center justify-center shadow-md">
                <Sparkles className="w-5 h-5 text-white" />
              </div>
              <div>
                <h2 className="font-semibold text-slate-900 dark:text-slate-100">Generate Flashcards</h2>
                <p className="text-xs text-slate-400">AI creates cards just for you</p>
              </div>
            </div>
            <motion.button whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }} onClick={onClose}
              className="w-9 h-9 rounded-lg bg-slate-100 dark:bg-slate-700 hover:bg-slate-200
                dark:hover:bg-slate-600 flex items-center justify-center transition-colors">
              <X className="w-4 h-4 text-slate-600 dark:text-slate-400" />
            </motion.button>
          </div>

          {/* Error */}
          {(generateError || fieldErr) && (
            <div className="mb-4 flex items-center gap-2 px-4 py-3 bg-red-50 dark:bg-red-900/20
              border border-red-200 dark:border-red-800 rounded-xl text-sm text-red-600 dark:text-red-400">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              {fieldErr || generateError}
            </div>
          )}

          {/* Mode tabs */}
          <div className="flex gap-2 p-1 bg-slate-100 dark:bg-slate-900/60 rounded-xl mb-5">
            {[
              { id: 'topic', label: 'From Topic',   icon: BookOpen },
              { id: 'pdf',   label: 'From My PDFs', icon: FileText },
            ].map((tab) => (
              <motion.button key={tab.id} whileTap={{ scale: 0.97 }}
                onClick={() => setMode(tab.id as 'topic' | 'pdf')}
                className={`flex-1 flex items-center justify-center gap-2 py-2.5 rounded-lg text-sm
                  font-medium transition-all ${mode === tab.id
                    ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-sm'
                    : 'text-slate-500 hover:text-slate-700 dark:hover:text-slate-300'
                  }`}>
                <tab.icon className="w-4 h-4" /> {tab.label}
              </motion.button>
            ))}
          </div>

          <div className="space-y-4">

            {/* ── Topic mode ── */}
            {mode === 'topic' && (
              <div>
                <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                  Topic <span className="text-red-400">*</span>
                </label>
                <textarea
                  value={topic} onChange={(e) => setTopic(e.target.value)} rows={3}
                  placeholder="e.g. The French Revolution, Photosynthesis, Binary Trees…"
                  className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-200
                    dark:border-slate-600/50 rounded-xl px-4 py-2.5 text-sm text-slate-900
                    dark:text-slate-100 placeholder-slate-400 focus:outline-none
                    focus:ring-2 focus:ring-cyan-500/50 resize-none"
                />
                <p className="mt-1.5 text-xs text-slate-400">
                  AI automatically searches your uploaded PDFs for relevant context.
                </p>
              </div>
            )}

            {/* ── PDF mode — clickable card list instead of <select> ── */}
            {mode === 'pdf' && (
              <>
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-2">
                    Select PDF <span className="text-red-400">*</span>
                  </label>

                  {pdfsLoading ? (
                    <div className="flex items-center gap-2 text-sm text-slate-400 py-2">
                      <Loader2 className="w-4 h-4 animate-spin" /> Loading your indexed PDFs…
                    </div>
                  ) : pdfs.length === 0 ? (
                    <div className="flex items-start gap-2 px-4 py-3 bg-amber-50 dark:bg-amber-900/20
                      border border-amber-200 dark:border-amber-800 rounded-xl text-sm
                      text-amber-700 dark:text-amber-400">
                      <AlertCircle className="w-4 h-4 flex-shrink-0 mt-0.5" />
                      <span>No indexed PDFs found. Upload PDFs from the Documents page first.</span>
                    </div>
                  ) : (
                    // Clickable cards instead of <select> — avoids all controlled-value issues
                    <div className="flex flex-col gap-2 max-h-40 overflow-y-auto pr-1">
                      {pdfs.map((p) => (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => setSelectedPdf(p)}
                          className={`w-full text-left px-4 py-2.5 rounded-xl border text-sm
                            transition-all ${
                            selectedPdf?.id === p.id
                              ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-900/20 text-cyan-700 dark:text-cyan-300 font-medium'
                              : 'border-slate-200 dark:border-slate-600 text-slate-700 dark:text-slate-300 hover:border-slate-300 dark:hover:border-slate-500'
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span>{p.title}</span>
                            {selectedPdf?.id === p.id && (
                              <span className="text-cyan-500 text-xs font-bold">✓ Selected</span>
                            )}
                          </div>
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Optional focus topic */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                    Focus topic <span className="text-slate-400 font-normal">(optional)</span>
                  </label>
                  <input
                    value={pdfTopic} onChange={(e) => setPdfTopic(e.target.value)}
                    placeholder="e.g. Chapter 3, sorting algorithms…"
                    className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-200
                      dark:border-slate-600/50 rounded-xl px-4 py-2.5 text-sm text-slate-900
                      dark:text-slate-100 placeholder-slate-400 focus:outline-none
                      focus:ring-2 focus:ring-cyan-500/50"
                  />
                </div>
              </>
            )}

            {/* Number of cards */}
            <div>
              <label className="flex items-center justify-between text-sm font-medium
                text-slate-700 dark:text-slate-300 mb-2">
                <span>Number of cards</span>
                <span className="text-cyan-500 font-bold">{numCards}</span>
              </label>
              <input type="range" min={3} max={50} step={1} value={numCards}
                onChange={(e) => setNumCards(Number(e.target.value))}
                className="w-full h-2 bg-slate-200 dark:bg-slate-700 rounded-full
                  appearance-none cursor-pointer accent-cyan-500" />
              <div className="flex justify-between text-xs text-slate-400 mt-1">
                <span>3</span><span>50</span>
              </div>
            </div>

            {/* Optional deck title */}
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                Deck title <span className="text-slate-400 font-normal">(optional)</span>
              </label>
              <input value={title} onChange={(e) => setTitle(e.target.value)}
                placeholder="Auto-generated from topic…"
                className="w-full bg-slate-50 dark:bg-slate-900/50 border border-slate-200
                  dark:border-slate-600/50 rounded-xl px-4 py-2.5 text-sm text-slate-900
                  dark:text-slate-100 placeholder-slate-400 focus:outline-none
                  focus:ring-2 focus:ring-cyan-500/50" />
            </div>
          </div>

          {/* Footer */}
          <div className="flex gap-3 mt-6">
            <motion.button whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.97 }} onClick={onClose}
              className="flex-1 px-5 py-2.5 bg-slate-100 dark:bg-slate-700/60 text-slate-700
                dark:text-slate-300 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700
                transition-colors font-medium">
              Cancel
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02, boxShadow: '0 8px 24px rgba(6,182,212,0.25)' }}
              whileTap={{ scale: 0.97 }}
              onClick={handleGenerate}
              disabled={isGenerating || (mode === 'pdf' && pdfs.length === 0)}
              className="flex-1 px-5 py-2.5 bg-gradient-to-r from-cyan-500 to-purple-500 text-white
                rounded-lg font-medium shadow-md flex items-center justify-center gap-2
                transition-all disabled:opacity-60">
              {isGenerating
                ? <><Loader2 className="w-4 h-4 animate-spin" /> Generating…</>
                : <><Sparkles className="w-4 h-4" /> Generate</>
              }
            </motion.button>
          </div>

        </div>
      </motion.div>
    </motion.div>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────

export default function Flashcards() {
  const {
    decks,
    decksLoading,
    activeDeck,
    deckLoading,
    fetchDecks,
    openDeck,
  } = useFlashcardStore();

  const [currentDeck, setCurrentDeck]     = useState(0);
  const [currentCard, setCurrentCard]     = useState(0);
  const [isFlipped, setIsFlipped]         = useState(false);
  const [masteredCards, setMasteredCards] = useState<number[]>([]);
  const [showGenerate, setShowGenerate]   = useState(false);

  useEffect(() => { fetchDecks(); }, [fetchDecks]);

  useEffect(() => {
    if (decks.length > 0 && decks[currentDeck]) {
      openDeck(decks[currentDeck].id);
      setCurrentCard(0);
      setIsFlipped(false);
      setMasteredCards([]);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentDeck, decks.length]);

  const cards    = activeDeck?.cards ?? [];
  const card     = cards[currentCard];
  const color    = deckColor(currentDeck);
  const progress = cards.length > 0 ? ((currentCard + 1) / cards.length) * 100 : 0;

  const nextCard = () => {
    if (currentCard < cards.length - 1) { setCurrentCard(currentCard + 1); setIsFlipped(false); }
  };
  const prevCard = () => {
    if (currentCard > 0) { setCurrentCard(currentCard - 1); setIsFlipped(false); }
  };
  const markMastered = (mastered: boolean) => {
    if (mastered && !masteredCards.includes(currentCard))
      setMasteredCards([...masteredCards, currentCard]);
    else if (!mastered)
      setMasteredCards(masteredCards.filter((i) => i !== currentCard));
    nextCard();
  };

  return (
    <div className="p-8">

      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
        className="mb-8 flex items-start justify-between">
        <div>
          <h1 className="text-slate-900 dark:text-slate-100 mb-2">Flashcards</h1>
          <p className="text-slate-500 dark:text-slate-400">
            Master key concepts with AI-generated flashcards
          </p>
        </div>
        <motion.button
          whileHover={{ scale: 1.03, boxShadow: '0 8px 24px rgba(6,182,212,0.25)' }}
          whileTap={{ scale: 0.97 }}
          onClick={() => setShowGenerate(true)}
          className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-cyan-500
            to-purple-500 text-white rounded-xl font-medium shadow-md transition-all text-sm">
          <Plus className="w-4 h-4" /> New Deck
        </motion.button>
      </motion.div>

      {decksLoading && (
        <div className="flex justify-center py-12">
          <Loader2 className="w-7 h-7 animate-spin text-cyan-500" />
        </div>
      )}

      {!decksLoading && decks.length === 0 && (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
          className="flex flex-col items-center justify-center py-24 text-center">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-cyan-500/20 to-purple-500/20
            flex items-center justify-center mx-auto mb-5">
            <Layers className="w-10 h-10 text-cyan-400" />
          </div>
          <h2 className="text-slate-700 dark:text-slate-300 font-semibold text-lg mb-2">
            No flashcard decks yet
          </h2>
          <p className="text-slate-400 text-sm mb-6 max-w-xs">
            Generate your first deck from a topic or from your uploaded PDFs.
          </p>
          <motion.button
            whileHover={{ scale: 1.03, boxShadow: '0 8px 24px rgba(6,182,212,0.25)' }}
            whileTap={{ scale: 0.97 }}
            onClick={() => setShowGenerate(true)}
            className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-cyan-500
              to-purple-500 text-white rounded-xl font-medium shadow-md text-sm">
            <Sparkles className="w-4 h-4" /> Generate your first deck
          </motion.button>
        </motion.div>
      )}

      {!decksLoading && decks.length > 0 && (
        <>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="flex gap-4 mb-8 overflow-x-auto pb-2">
            {decks.map((d, index) => {
              const c = deckColor(index);
              return (
                <motion.button key={d.id} whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}
                  onClick={() => setCurrentDeck(index)}
                  className={`flex items-center gap-3 px-6 py-3 rounded-xl whitespace-nowrap
                    transition-all shadow-sm ${currentDeck === index
                      ? `bg-gradient-to-r from-${c}-500 to-purple-500 text-white shadow-md`
                      : 'bg-white dark:bg-slate-800/50 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-700/50 border border-slate-200 dark:border-slate-700/50'
                    }`}>
                  <Layers className="w-5 h-5" />
                  <div className="text-left">
                    <div className="text-sm font-medium">{d.title}</div>
                    <div className="text-xs opacity-75">{d.card_count} cards</div>
                  </div>
                </motion.button>
              );
            })}
          </motion.div>

          <div className="max-w-3xl mx-auto">
            {deckLoading && (
              <div className="flex justify-center py-16">
                <Loader2 className="w-7 h-7 animate-spin text-cyan-500" />
              </div>
            )}

            {!deckLoading && cards.length > 0 && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }} className="mb-6">
                <div className="flex justify-between text-slate-600 dark:text-slate-400 mb-2 text-sm">
                  <span>Card {currentCard + 1} of {cards.length}</span>
                  <span>{masteredCards.length} mastered</span>
                </div>
                <div className="h-2 bg-slate-200 dark:bg-slate-800/50 rounded-full overflow-hidden">
                  <motion.div initial={{ width: 0 }} animate={{ width: `${progress}%` }}
                    className={`h-full bg-gradient-to-r from-${color}-500 to-purple-500`} />
                </div>
              </motion.div>
            )}

            {!deckLoading && card && (
              <motion.div initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.3 }} className="perspective-1000 mb-8">
                <motion.div className="relative h-96 cursor-pointer"
                  onClick={() => {
                    setIsFlipped(!isFlipped);
                    logActivity({ activity_type: 'flashcard_review', content_title: 'Flashcard session', duration_secs: 0 });
                  }}
                  style={{ transformStyle: 'preserve-3d' }}
                  animate={{ rotateY: isFlipped ? 180 : 0 }}
                  transition={{ duration: 0.6 }}>
                  <div className="absolute inset-0 bg-white dark:bg-slate-800/50 backdrop-blur-xl
                    border border-slate-200 dark:border-slate-700/50 rounded-2xl p-8
                    flex flex-col items-center justify-center shadow-sm dark:shadow-none"
                    style={{ backfaceVisibility: 'hidden' }}>
                    <div className={`w-16 h-16 bg-gradient-to-br from-${color}-500/20
                      to-purple-500/20 rounded-full flex items-center justify-center mb-6`}>
                      <RotateCw className={`w-8 h-8 text-${color}-500`} />
                    </div>
                    <h3 className="text-slate-900 dark:text-slate-100 text-center mb-4">Question</h3>
                    <p className="text-slate-800 dark:text-slate-200 text-center text-lg">{card.question}</p>
                    <p className="text-slate-500 dark:text-slate-500 mt-8 text-sm">Click to reveal answer</p>
                  </div>
                  <div className={`absolute inset-0 bg-gradient-to-br from-${color}-50 to-purple-50
                    dark:from-${color}-500/10 dark:to-purple-500/10 backdrop-blur-xl
                    border border-${color}-200 dark:border-${color}-500/30 rounded-2xl p-8
                    flex flex-col items-center justify-center shadow-md dark:shadow-none`}
                    style={{ backfaceVisibility: 'hidden', transform: 'rotateY(180deg)' }}>
                    <h3 className="text-slate-900 dark:text-slate-100 text-center mb-4">Answer</h3>
                    <p className="text-slate-800 dark:text-slate-200 text-center text-lg leading-relaxed">{card.answer}</p>
                  </div>
                </motion.div>
              </motion.div>
            )}

            {!deckLoading && cards.length > 0 && (
              <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }} className="flex items-center justify-between">
                <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                  onClick={prevCard} disabled={currentCard === 0}
                  className="p-3 bg-white dark:bg-slate-800/50 border border-slate-200
                    dark:border-slate-700/50 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed
                    hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors shadow-sm">
                  <ChevronLeft className="w-6 h-6 text-slate-600 dark:text-slate-300" />
                </motion.button>
                <div className="flex gap-4">
                  <motion.button
                    whileHover={{ scale: 1.05, boxShadow: '0 6px 16px rgba(239,68,68,0.2)' }}
                    whileTap={{ scale: 0.95 }} onClick={() => markMastered(false)}
                    className="flex items-center gap-2 px-6 py-3 bg-red-50 dark:bg-red-500/20
                      border border-red-200 dark:border-red-500/30 text-red-600 dark:text-red-400
                      rounded-xl hover:bg-red-100 dark:hover:bg-red-500/30 transition-all shadow-sm">
                    <X className="w-5 h-5" /><span className="text-sm font-medium">Still Learning</span>
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.05, boxShadow: '0 6px 16px rgba(34,197,94,0.2)' }}
                    whileTap={{ scale: 0.95 }} onClick={() => markMastered(true)}
                    className="flex items-center gap-2 px-6 py-3 bg-green-50 dark:bg-green-500/20
                      border border-green-200 dark:border-green-500/30 text-green-600 dark:text-green-400
                      rounded-xl hover:bg-green-100 dark:hover:bg-green-500/30 transition-all shadow-sm">
                    <Check className="w-5 h-5" /><span className="text-sm font-medium">Mastered</span>
                  </motion.button>
                </div>
                <motion.button whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}
                  onClick={nextCard} disabled={currentCard === cards.length - 1}
                  className="p-3 bg-white dark:bg-slate-800/50 border border-slate-200
                    dark:border-slate-700/50 rounded-xl disabled:opacity-50 disabled:cursor-not-allowed
                    hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors shadow-sm">
                  <ChevronRight className="w-6 h-6 text-slate-600 dark:text-slate-300" />
                </motion.button>
              </motion.div>
            )}
          </div>
        </>
      )}

      <AnimatePresence>
        {showGenerate && <GenerateModal onClose={() => setShowGenerate(false)} />}
      </AnimatePresence>
    </div>
  );
}