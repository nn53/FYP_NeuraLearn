// src/store/materialStore.ts
import { create } from "zustand";
import api from "../lib/axios";

// ── Types ─────────────────────────────────────────────────────────────────────
// 🔄 REMOVED: "flashcard" — flashcard generation is not an admin material function
export type MaterialSubject = "pdf" | "pastpaper" | "video" | "notes";

export interface Material {
  id: number;
  title: string;
  description: string;
  file: string;
  subject: MaterialSubject;
  semester: number;
  is_approved: boolean;
  uploaded_by: number;
  uploaded_by_username: string;
  created_at: string;
  updated_at: string;
}

export interface UploadPayload {
  title: string;
  description?: string;
  file: File;
  subject: MaterialSubject;
  semester: number;
  department?: string;
}

interface MaterialState {
  materials: Material[];
  pendingMaterials: Material[];
  isLoading: boolean;
  isUploading: boolean;
  error: string | null;

  fetchMaterials: (params?: {
    semester?: number;
    subject?: MaterialSubject;
  }) => Promise<void>;
  fetchPending: () => Promise<void>;
  uploadMaterial: (payload: UploadPayload) => Promise<Material>;
  approveMaterial: (id: number) => Promise<void>;
  deleteMaterial: (id: number) => Promise<void>;
  clearError: () => void;
}

const extractError = (err: unknown, fallback: string): string => {
  const data = (err as { response?: { data?: Record<string, unknown> } })
    ?.response?.data;
  if (!data) return fallback;
  return Object.values(data).flat().join(" ") || fallback;
};

export const useMaterialStore = create<MaterialState>()((set) => ({
  materials: [],
  pendingMaterials: [],
  isLoading: false,
  isUploading: false,
  error: null,

  clearError: () => set({ error: null }),

  fetchMaterials: async (params) => {
    set({ isLoading: true, error: null });
    try {
      const query: Record<string, string | number> = {};
      if (params?.semester) query.semester = params.semester;
      if (params?.subject)  query.subject  = params.subject;

      const { data } = await api.get<Material[]>("/materials/", { params: query });
      set({ materials: data, isLoading: false });
    } catch (err) {
      set({ error: extractError(err, "Failed to load materials."), isLoading: false });
    }
  },

  fetchPending: async () => {
    set({ isLoading: true, error: null });
    try {
      const { data } = await api.get<Material[]>("/materials/pending/");
      set({ pendingMaterials: data, isLoading: false });
    } catch (err) {
      set({ error: extractError(err, "Failed to load pending materials."), isLoading: false });
    }
  },

  uploadMaterial: async (payload) => {
    set({ isUploading: true, error: null });
    try {
      const formData = new FormData();
      formData.append("title",    payload.title);
      if (payload.description) formData.append("description", payload.description);
      formData.append("file",     payload.file);
      formData.append("subject",  payload.subject);
      formData.append("semester", String(payload.semester));

      const { data } = await api.post<Material>("/materials/create/", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      set((state) => ({ materials: [data, ...state.materials], isUploading: false }));
      return data;
    } catch (err) {
      const message = extractError(err, "Upload failed. Please try again.");
      set({ error: message, isUploading: false });
      throw err;
    }
  },

  approveMaterial: async (id) => {
    try {
      await api.post(`/materials/${id}/approve/`);
      set((state) => ({
        pendingMaterials: state.pendingMaterials.filter((m) => m.id !== id),
      }));
    } catch (err) {
      set({ error: extractError(err, "Approval failed.") });
      throw err;
    }
  },

  deleteMaterial: async (id) => {
    try {
      await api.delete(`/materials/${id}/`);
      set((state) => ({
        materials:        state.materials.filter((m) => m.id !== id),
        pendingMaterials: state.pendingMaterials.filter((m) => m.id !== id),
      }));
    } catch (err) {
      set({ error: extractError(err, "Delete failed.") });
      throw err;
    }
  },
}));