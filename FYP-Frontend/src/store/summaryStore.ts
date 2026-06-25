// src/stores/summaryStore.ts
import { create } from "zustand";
import { summaryService } from "../services/summaryService";
import type {
  SummaryListItem,
  SummaryDetail,
  MaterialFile,
} from "../types/summary";

interface SummaryState {
  // Data
  summaries:       SummaryListItem[];
  currentSummary:  SummaryDetail | null;
  materials:       MaterialFile[];   // for PDF picker modal

  // UI
  isGenerating:    boolean;
  isLoading:       boolean;
  isLoadingMaterials: boolean;
  error:           string | null;

  // Form
  selectedMaterialId: number | null;
  extraInstructions:  string;

  // Actions
  fetchSummaries:       () => Promise<void>;
  fetchMaterials:       () => Promise<void>;
  loadSummary:          (id: number) => Promise<void>;
  setSelectedMaterial:  (id: number | null) => void;
  setExtraInstructions: (v: string) => void;
  generateFromMaterial: () => Promise<void>;
  deleteSummary:        (id: number) => Promise<void>;
  setCurrentSummary:    (s: SummaryDetail | null) => void;
  clearError:           () => void;
}

export const useSummaryStore = create<SummaryState>((set, get) => ({
  summaries:          [],
  currentSummary:     null,
  materials:          [],
  isGenerating:       false,
  isLoading:          false,
  isLoadingMaterials: false,
  error:              null,
  selectedMaterialId: null,
  extraInstructions:  "",

  clearError:           () => set({ error: null }),
  setSelectedMaterial:  (id) => set({ selectedMaterialId: id }),
  setExtraInstructions: (v)  => set({ extraInstructions: v }),
  setCurrentSummary:    (s)  => set({ currentSummary: s }),

  fetchSummaries: async () => {
    set({ isLoading: true, error: null });
    try {
      const summaries = await summaryService.list();
      set({ summaries });
    } catch {
      set({ error: "Failed to load summaries." });
    } finally {
      set({ isLoading: false });
    }
  },

  fetchMaterials: async () => {
    set({ isLoadingMaterials: true });
    try {
      const materials = await summaryService.fetchMaterials();
      set({ materials });
    } catch {
      set({ error: "Failed to load PDFs." });
    } finally {
      set({ isLoadingMaterials: false });
    }
  },

  loadSummary: async (id) => {
    set({ isLoading: true, error: null });
    try {
      const detail = await summaryService.get(id);
      set({ currentSummary: detail });
    } catch {
      set({ error: "Failed to load summary." });
    } finally {
      set({ isLoading: false });
    }
  },

  generateFromMaterial: async () => {
    const { selectedMaterialId, extraInstructions } = get();
    if (!selectedMaterialId) {
      set({ error: "Please select a PDF first." });
      return;
    }
    set({ isGenerating: true, error: null, currentSummary: null });
    try {
      const detail = await summaryService.generateFromMaterial(
        selectedMaterialId,
        extraInstructions || undefined
      );
      set((state) => ({
        currentSummary: detail,
        summaries: [
          { ...detail } as SummaryListItem,
          ...state.summaries.filter((s) => s.id !== detail.id),
        ],
      }));
    } catch (err: any) {
      const msg =
        err?.response?.data?.detail ||
        err?.response?.data?.error ||
        "Failed to generate summary. Please try again.";
      set({ error: msg });
    } finally {
      set({ isGenerating: false });
    }
  },

  deleteSummary: async (id) => {
    try {
      await summaryService.delete(id);
      set((state) => ({
        summaries:      state.summaries.filter((s) => s.id !== id),
        currentSummary: state.currentSummary?.id === id ? null : state.currentSummary,
      }));
    } catch {
      set({ error: "Failed to delete summary." });
    }
  },
}));