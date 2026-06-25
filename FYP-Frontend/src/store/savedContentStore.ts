// src/app/store/savedContentStore.ts

import { create } from "zustand";
import { devtools } from "zustand/middleware";
import api from "../lib/axios"; // ✅ correct axios instance
import type {
  SavedContentItem,
  SavePayload,
  UnsaveByContentPayload,
  ContentType,
} from "../types/savedContent";

interface SavedContentState {
  // ── Data ──────────────────────────────────────────
  items: SavedContentItem[];
  totalCount: number;

  // ── UI state ──────────────────────────────────────
  isLoading: boolean;
  isSaving: boolean;
  isUnsaving: boolean;
  error: string | null;

  // ── Active filter ─────────────────────────────────
  activeFilter: ContentType | "all";

  // ── Derived helper ────────────────────────────────
  /** Returns true if a given content_id + type is already saved */
  isSaved: (content_type: ContentType, content_id: number) => boolean;

  // ── Actions ───────────────────────────────────────
  fetchSavedContent: (filter?: ContentType | "all") => Promise<void>;
  saveContent: (payload: SavePayload) => Promise<void>;
  unsaveById: (saveRecordId: number) => Promise<void>;
  unsaveByContent: (payload: UnsaveByContentPayload) => Promise<void>;
  setFilter: (filter: ContentType | "all") => void;
  clearError: () => void;
  reset: () => void;
}

const initialState = {
  items: [],
  totalCount: 0,
  isLoading: false,
  isSaving: false,
  isUnsaving: false,
  error: null,
  activeFilter: "all" as const,
};

export const useSavedContentStore = create<SavedContentState>()(
  devtools(
    (set, get) => ({
      ...initialState,

      // ── Derived ───────────────────────────────────
      isSaved: (content_type, content_id) =>
        get().items.some(
          (item) =>
            item.content_type === content_type &&
            item.content_id === content_id
        ),

      // ── Fetch list ────────────────────────────────
      fetchSavedContent: async (filter = "all") => {
        set({ isLoading: true, error: null, activeFilter: filter });
        try {
          const params: Record<string, string> = {};
          if (filter !== "all") params.type = filter;

          const { data } = await api.get<SavedContentItem[]>(
            "/saved-content/",
            { params }
          );

          set({
            items: data,
            totalCount: data.length,
            isLoading: false,
          });
        } catch (err: unknown) {
          const message =
            err instanceof Error ? err.message : "Failed to load saved content";
          set({ error: message, isLoading: false });
        }
      },

      // ── Save a new item ───────────────────────────
      saveContent: async (payload) => {
        set({ isSaving: true, error: null });
        try {
          const { data } = await api.post<SavedContentItem>(
            "/saved-content/",
            payload
          );

          set((state) => ({
            items: [data, ...state.items],
            totalCount: state.totalCount + 1,
            isSaving: false,
          }));
        } catch (err: unknown) {
          const message =
            err instanceof Error ? err.message : "Failed to save content";
          set({ error: message, isSaving: false });
          throw err; // re-throw so the component can show a toast
        }
      },

      // ── Unsave by save-record pk ──────────────────
      unsaveById: async (saveRecordId) => {
        set({ isUnsaving: true, error: null });
        try {
          await api.delete(`/saved-content/${saveRecordId}/`);
          set((state) => ({
            items: state.items.filter((i) => i.id !== saveRecordId),
            totalCount: state.totalCount - 1,
            isUnsaving: false,
          }));
        } catch (err: unknown) {
          const message =
            err instanceof Error ? err.message : "Failed to unsave";
          set({ error: message, isUnsaving: false });
          throw err;
        }
      },

      // ── Unsave by content identity ─────────────────
      unsaveByContent: async (payload) => {
        set({ isUnsaving: true, error: null });
        try {
          await api.delete("/saved-content/unsave/", {
            data: payload,
          });
          set((state) => ({
            items: state.items.filter(
              (i) =>
                !(
                  i.content_type === payload.content_type &&
                  i.content_id === payload.content_id
                )
            ),
            totalCount: state.totalCount - 1,
            isUnsaving: false,
          }));
        } catch (err: unknown) {
          const message =
            err instanceof Error ? err.message : "Failed to unsave";
          set({ error: message, isUnsaving: false });
          throw err;
        }
      },

      // ── Filter ────────────────────────────────────
      setFilter: (filter) => {
        get().fetchSavedContent(filter);
      },

      clearError: () => set({ error: null }),
      reset: () => set(initialState),
    }),
    { name: "SavedContentStore" }
  )
);