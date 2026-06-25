// src/store/pastpaperStore.ts
// Works with BOTH backends:
//   - apps/materials  (file field)
//   - apps/pastpapers (file_url field)
// Both serializers now return inline_url and download_url.

import { create } from "zustand";
import api from "../lib/axios";

export type ExamType = "Final" | "Midterm" | "Quiz";

export interface PastPaper {
  id: number;
  title: string;
  description: string;

  // ── File fields (materials backend uses "file", pastpapers uses "file_url") ─
  file?:     string;      // raw Cloudinary URL — materials app
  file_url?: string;      // raw Cloudinary URL — pastpapers app

  // ── Pre-built URLs from serializer (both backends now return these) ─────────
  inline_url:   string;   // Eye button  — browser renders PDF
  download_url: string;   // Download    — browser saves PDF

  // ── Pastpapers-specific fields ────────────────────────────────────────────
  file_name?:   string;
  subject?:     string;
  department?:  string;
  semester:     number;
  year?:        number;
  exam_type?:   ExamType;
  pages?:       number;

  is_approved?: boolean;
  uploaded_by:  number;
  uploaded_by_username: string;
  created_at:   string;
  updated_at:   string;

  // ── Decoded from description (materials backend) ──────────────────────────
  _subject?:    string;
  _department?: string;
  _exam_type?:  ExamType;
  _year?:       number;
  _pages?:      number;
}

export interface UploadPastPaperPayload {
  title:      string;
  subject:    string;
  department: string;
  semester:   number;
  year:       number;
  exam_type:  ExamType;
  pages:      number;
  file:       File;
}

export interface PastPaperFilters {
  semester?: number | "";
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function encodeDesc(p: Omit<UploadPastPaperPayload, "title" | "semester" | "file">): string {
  return JSON.stringify({
    subject:    p.subject,
    department: p.department,
    examType:   p.exam_type,
    year:       p.year,
    pages:      p.pages,
  });
}

function decode(paper: PastPaper): PastPaper {
  // For pastpapers app — these fields come directly from the model
  if (paper.subject && paper.subject !== "pastpaper") {
    return {
      ...paper,
      _subject:    paper.subject,
      _department: paper.department,
      _exam_type:  paper.exam_type,
      _year:       paper.year,
      _pages:      paper.pages,
    };
  }
  // For materials app — extra fields are JSON-encoded in description
  try {
    const m = JSON.parse(paper.description ?? "{}");
    return {
      ...paper,
      _subject:    m.subject    ?? "",
      _department: m.department ?? "",
      _exam_type:  m.examType   ?? "Final",
      _year:       m.year       ?? 0,
      _pages:      m.pages      ?? 0,
    };
  } catch {
    return { ...paper, _subject: "", _department: "", _exam_type: "Final", _year: 0, _pages: 0 };
  }
}

/** Returns the raw file URL regardless of which backend field name is used */
export function getRawUrl(paper: PastPaper): string {
  return paper.file_url || paper.file || "";
}

const extractError = (err: unknown, fallback: string): string => {
  const data = (err as { response?: { data?: Record<string, unknown> } })?.response?.data;
  if (!data) return fallback;
  return Object.values(data).flat().filter(v => typeof v === "string").join(" ") || fallback;
};

// ─── Store ────────────────────────────────────────────────────────────────────

interface PastPaperState {
  papers:      PastPaper[];
  isLoading:   boolean;
  isUploading: boolean;
  error:       string | null;
  fetchPapers:  (filters?: PastPaperFilters) => Promise<void>;
  uploadPaper:  (payload: UploadPastPaperPayload) => Promise<PastPaper>;
  deletePaper:  (id: number) => Promise<void>;
  clearError:   () => void;
}

export const usePastPaperStore = create<PastPaperState>()((set) => ({
  papers: [], isLoading: false, isUploading: false, error: null,

  clearError: () => set({ error: null }),

  fetchPapers: async (filters = {}) => {
    set({ isLoading: true, error: null });
    try {
      const params: Record<string, string | number> = { subject: "pastpaper" };
      if (filters.semester) params.semester = filters.semester;
      const { data } = await api.get<PastPaper[]>("/materials/", { params });
      set({ papers: data.map(decode), isLoading: false });
    } catch (err) {
      set({ error: extractError(err, "Failed to load past papers."), isLoading: false });
    }
  },

  uploadPaper: async (payload) => {
    set({ isUploading: true, error: null });
    try {
      const form = new FormData();
      form.append("title",       payload.title);
      form.append("description", encodeDesc(payload));
      form.append("file",        payload.file);
      form.append("subject",     "pastpaper");
      form.append("semester",    String(payload.semester));

      const { data } = await api.post<PastPaper>("/materials/create/", form, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      const decoded = decode(data);
      set((state) => ({ papers: [decoded, ...state.papers], isUploading: false }));
      return decoded;
    } catch (err) {
      const message = extractError(err, "Upload failed.");
      set({ error: message, isUploading: false });
      throw err;
    }
  },

  deletePaper: async (id) => {
    try {
      await api.delete(`/materials/${id}/`);
      set((state) => ({ papers: state.papers.filter((p) => p.id !== id) }));
    } catch (err) {
      set({ error: extractError(err, "Delete failed.") });
      throw err;
    }
  },
}));