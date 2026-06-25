// src/app/components/ui/GenerateSummaryModal.tsx

import { useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  X,
  FileUp,
  BookOpen,
  Loader2,
  ChevronRight,
  AlertCircle,
} from 'lucide-react';
import { useSummaryStore, useSummaryGenerating } from '../../store/summaryStore';
import type {
  GenerateFromFilePayload,
  GenerateFromTopicPayload,
} from '../../types/summary';

const ACCEPTED = '.pdf,.txt,.md,.docx';

type Tab = 'topic' | 'file';

interface Props {
  open:       boolean;
  onClose:    () => void;
  onCreated?: (id: number) => void;
}

export default function GenerateSummaryModal({ open, onClose, onCreated }: Props) {
  const { generateFromTopic, generateFromFile } = useSummaryStore();
  const generating = useSummaryGenerating();

  const [tab, setTab] = useState<Tab>('topic');

  // topic form
  const [topic,              setTopic]              = useState('');
  const [topicTitle,         setTopicTitle]         = useState('');
  const [topicInstructions,  setTopicInstructions]  = useState('');

  // file form
  const [file,               setFile]               = useState<File | null>(null);
  const [fileTitle,          setFileTitle]          = useState('');
  const [fileInstructions,   setFileInstructions]   = useState('');
  const [dragOver,           setDragOver]           = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [localError, setLocalError] = useState('');

  const reset = () => {
    setTopic(''); setTopicTitle(''); setTopicInstructions('');
    setFile(null); setFileTitle(''); setFileInstructions('');
    setLocalError('');
    setTab('topic');
  };

  const handleClose = () => {
    if (generating) return;
    reset();
    onClose();
  };

  const handleTopicSubmit = async () => {
    if (!topic.trim()) { setLocalError('Please enter a topic.'); return; }
    setLocalError('');

    const payload: GenerateFromTopicPayload = {
      topic: topic.trim(),
      ...(topicTitle.trim()       && { title:              topicTitle.trim() }),
      ...(topicInstructions.trim() && { extra_instructions: topicInstructions.trim() }),
    };

    try {
      const detail = await generateFromTopic(payload);
      reset();
      onClose();
      onCreated?.(detail.id);
    } catch { /* toasted by store */ }
  };

  const handleFileSubmit = async () => {
    if (!file) { setLocalError('Please select a file.'); return; }
    setLocalError('');

    const payload: GenerateFromFilePayload = {
      upload_file: file,
      ...(fileTitle.trim()       && { title:              fileTitle.trim() }),
      ...(fileInstructions.trim() && { extra_instructions: fileInstructions.trim() }),
    };

    try {
      const detail = await generateFromFile(payload);
      reset();
      onClose();
      onCreated?.(detail.id);
    } catch { /* toasted by store */ }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) setFile(dropped);
  };

  const inputClass =
    'w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 ' +
    'bg-slate-50 dark:bg-slate-800/60 text-slate-900 dark:text-slate-100 ' +
    'placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-cyan-500/40 ' +
    'focus:border-cyan-500 transition-all text-sm disabled:opacity-50';

  return (
    <AnimatePresence>
      {open && (
        <>
          {/* Backdrop */}
          <motion.div
            key="backdrop"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={handleClose}
            className="fixed inset-0 z-40 bg-black/40 backdrop-blur-sm"
          />

          {/* Modal */}
          <motion.div
            key="modal"
            initial={{ opacity: 0, scale: 0.95, y: 20 }}
            animate={{ opacity: 1, scale: 1,    y: 0  }}
            exit={{   opacity: 0, scale: 0.95, y: 20  }}
            transition={{ type: 'spring', stiffness: 320, damping: 28 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
          >
            <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700/60 overflow-hidden pointer-events-auto">

              {/* Header */}
              <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div>
                  <h2 className="text-slate-900 dark:text-slate-100 font-semibold text-lg">
                    Generate Summary
                  </h2>
                  <p className="text-slate-500 dark:text-slate-400 text-sm mt-0.5">
                    AI will write a detailed summary with key points
                  </p>
                </div>
                <button
                  onClick={handleClose}
                  disabled={generating}
                  className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors disabled:opacity-40"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Tabs */}
              <div className="flex gap-1 p-2 mx-6 mt-4 bg-slate-100 dark:bg-slate-800/60 rounded-xl">
                {(['topic', 'file'] as Tab[]).map((t) => (
                  <button
                    key={t}
                    onClick={() => { setTab(t); setLocalError(''); }}
                    disabled={generating}
                    className={`flex-1 flex items-center justify-center gap-2 py-2.5 px-4 rounded-lg text-sm font-medium transition-all duration-200 ${
                      tab === t
                        ? 'bg-white dark:bg-slate-700 text-slate-900 dark:text-slate-100 shadow-sm'
                        : 'text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-300'
                    }`}
                  >
                    {t === 'topic'
                      ? <><BookOpen className="w-4 h-4" /> Topic</>
                      : <><FileUp   className="w-4 h-4" /> Upload File</>
                    }
                  </button>
                ))}
              </div>

              {/* Form body */}
              <div className="px-6 py-5 space-y-4">
                <AnimatePresence mode="wait">
                  {tab === 'topic' ? (
                    <motion.div
                      key="topic"
                      initial={{ opacity: 0, x: -12 }}
                      animate={{ opacity: 1, x:   0 }}
                      exit={{   opacity: 0, x:  12 }}
                      transition={{ duration: 0.15 }}
                      className="space-y-4"
                    >
                      <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                          Topic <span className="text-red-400">*</span>
                        </label>
                        <input
                          value={topic}
                          onChange={(e) => setTopic(e.target.value)}
                          disabled={generating}
                          placeholder="e.g. The French Revolution"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                          Custom title
                          <span className="text-slate-400 font-normal ml-1">(optional)</span>
                        </label>
                        <input
                          value={topicTitle}
                          onChange={(e) => setTopicTitle(e.target.value)}
                          disabled={generating}
                          placeholder="Leave blank to use AI-suggested title"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                          Instructions for AI
                          <span className="text-slate-400 font-normal ml-1">(optional)</span>
                        </label>
                        <textarea
                          value={topicInstructions}
                          onChange={(e) => setTopicInstructions(e.target.value)}
                          disabled={generating}
                          rows={3}
                          placeholder="e.g. Focus on social causes; include key dates; keep it concise"
                          className={`${inputClass} resize-none`}
                        />
                      </div>
                    </motion.div>

                  ) : (
                    <motion.div
                      key="file"
                      initial={{ opacity: 0, x:  12 }}
                      animate={{ opacity: 1, x:   0 }}
                      exit={{   opacity: 0, x: -12 }}
                      transition={{ duration: 0.15 }}
                      className="space-y-4"
                    >
                      {/* Drop zone */}
                      <div
                        onClick={() => fileInputRef.current?.click()}
                        onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
                        onDragLeave={() => setDragOver(false)}
                        onDrop={handleDrop}
                        className={`flex flex-col items-center justify-center gap-3 py-8 px-4 rounded-xl border-2 border-dashed cursor-pointer transition-all ${
                          dragOver
                            ? 'border-cyan-500 bg-cyan-50 dark:bg-cyan-900/20'
                            : file
                            ? 'border-green-400 bg-green-50 dark:bg-green-900/20'
                            : 'border-slate-200 dark:border-slate-700 hover:border-slate-300 bg-slate-50 dark:bg-slate-800/40'
                        }`}
                      >
                        <FileUp className={`w-8 h-8 ${file ? 'text-green-500' : 'text-slate-400'}`} />
                        {file ? (
                          <div className="text-center">
                            <p className="text-sm font-medium text-green-700 dark:text-green-400">{file.name}</p>
                            <p className="text-xs text-slate-400 mt-0.5">
                              {(file.size / 1024).toFixed(1)} KB — click to change
                            </p>
                          </div>
                        ) : (
                          <div className="text-center">
                            <p className="text-sm font-medium text-slate-700 dark:text-slate-300">
                              Drop file here or click to browse
                            </p>
                            <p className="text-xs text-slate-400 mt-0.5">PDF · TXT · MD · DOCX</p>
                          </div>
                        )}
                        <input
                          ref={fileInputRef}
                          type="file"
                          accept={ACCEPTED}
                          className="hidden"
                          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
                        />
                      </div>

                      <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                          Custom title
                          <span className="text-slate-400 font-normal ml-1">(optional)</span>
                        </label>
                        <input
                          value={fileTitle}
                          onChange={(e) => setFileTitle(e.target.value)}
                          disabled={generating}
                          placeholder="Leave blank to use AI-suggested title"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1.5">
                          Instructions for AI
                          <span className="text-slate-400 font-normal ml-1">(optional)</span>
                        </label>
                        <textarea
                          value={fileInstructions}
                          onChange={(e) => setFileInstructions(e.target.value)}
                          disabled={generating}
                          rows={3}
                          placeholder="e.g. Focus on chapter 3 only; ignore the appendix"
                          className={`${inputClass} resize-none`}
                        />
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                {/* Inline error */}
                <AnimatePresence>
                  {localError && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className="flex items-center gap-2 text-red-600 dark:text-red-400 text-sm bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2"
                    >
                      <AlertCircle className="w-4 h-4 flex-shrink-0" />
                      {localError}
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>

              {/* Footer */}
              <div className="px-6 pb-6 flex gap-3">
                <button
                  onClick={handleClose}
                  disabled={generating}
                  className="flex-1 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors text-sm font-medium disabled:opacity-40"
                >
                  Cancel
                </button>
                <motion.button
                  whileHover={{ scale: generating ? 1 : 1.02 }}
                  whileTap={{ scale: 0.97 }}
                  onClick={tab === 'topic' ? handleTopicSubmit : handleFileSubmit}
                  disabled={generating}
                  className="flex-1 flex items-center justify-center gap-2 py-3 rounded-xl bg-gradient-to-r from-cyan-500 to-purple-500 text-white text-sm font-semibold shadow-sm disabled:opacity-60 disabled:cursor-not-allowed"
                >
                  {generating ? (
                    <><Loader2 className="w-4 h-4 animate-spin" /> Generating…</>
                  ) : (
                    <>Generate Summary <ChevronRight className="w-4 h-4" /></>
                  )}
                </motion.button>
              </div>

            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}