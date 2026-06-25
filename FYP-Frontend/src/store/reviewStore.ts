// src/app/store/reviewStore.ts

import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import api from '../lib/axios';
import type {
  StudentReview,
  AdminReview,
  ReviewStats,
  SubmitReviewPayload,
  ReviewCategory,
} from './../types/review';

interface ReviewState {
  // ── Student data ──────────────────────────────────────────────
  myReviews:     StudentReview[];

  // ── Admin data ────────────────────────────────────────────────
  adminReviews:  AdminReview[];
  reviewStats:   ReviewStats | null;

  // ── UI ────────────────────────────────────────────────────────
  isLoadingMy:     boolean;
  isLoadingAdmin:  boolean;
  isSubmitting:    boolean;
  error:           string | null;

  // ── Student actions ───────────────────────────────────────────
  fetchMyReviews:  () => Promise<void>;
  submitReview:    (payload: SubmitReviewPayload) => Promise<StudentReview | null>;
  updateReview:    (id: number, payload: Partial<SubmitReviewPayload>) => Promise<void>;
  deleteReview:    (id: number) => Promise<void>;

  // ── Admin actions ─────────────────────────────────────────────
  fetchAdminReviews: (filters?: AdminReviewFilters) => Promise<void>;
  fetchReviewStats:  () => Promise<void>;
  approveReview:     (id: number, approved: boolean) => Promise<void>;
  flagReview:        (id: number, flagged: boolean)  => Promise<void>;
  deleteAdminReview: (id: number) => Promise<void>;

  clearError: () => void;
}

export interface AdminReviewFilters {
  approved?: boolean;
  flagged?:  boolean;
  rating?:   number;
  category?: ReviewCategory;
}

export const useReviewStore = create<ReviewState>()(
  devtools(
    (set, get) => ({
      myReviews:      [],
      adminReviews:   [],
      reviewStats:    null,
      isLoadingMy:    false,
      isLoadingAdmin: false,
      isSubmitting:   false,
      error:          null,

      // ── GET /api/reviews/my/ ──────────────────────────────────
      fetchMyReviews: async () => {
        set({ isLoadingMy: true, error: null });
        try {
          const { data } = await api.get<StudentReview[]>('/reviews/my/');
          set({ myReviews: data, isLoadingMy: false });
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Failed to load reviews';
          set({ error: msg, isLoadingMy: false });
        }
      },

      // ── POST /api/reviews/my/ ─────────────────────────────────
      submitReview: async (payload) => {
        set({ isSubmitting: true, error: null });
        try {
          const { data } = await api.post<StudentReview>('/reviews/my/', payload);
          set(state => ({
            myReviews:   [data, ...state.myReviews],
            isSubmitting: false,
          }));
          return data;
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Failed to submit review';
          set({ error: msg, isSubmitting: false });
          return null;
        }
      },

      // ── PATCH /api/reviews/my/<pk>/ ───────────────────────────
      updateReview: async (id, payload) => {
        set({ isSubmitting: true, error: null });
        try {
          const { data } = await api.patch<StudentReview>(`/reviews/my/${id}/`, payload);
          set(state => ({
            myReviews:   state.myReviews.map(r => r.id === id ? data : r),
            isSubmitting: false,
          }));
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Failed to update review';
          set({ error: msg, isSubmitting: false });
          throw err;
        }
      },

      // ── DELETE /api/reviews/my/<pk>/ ──────────────────────────
      deleteReview: async (id) => {
        try {
          await api.delete(`/reviews/my/${id}/`);
          set(state => ({
            myReviews: state.myReviews.filter(r => r.id !== id),
          }));
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Failed to delete review';
          set({ error: msg });
          throw err;
        }
      },

      // ── GET /api/reviews/admin/ ───────────────────────────────
      fetchAdminReviews: async (filters = {}) => {
        set({ isLoadingAdmin: true, error: null });
        try {
          const params: Record<string, string> = {};
          if (filters.approved !== undefined) params.approved = String(filters.approved);
          if (filters.flagged  !== undefined) params.flagged  = String(filters.flagged);
          if (filters.rating)   params.rating   = String(filters.rating);
          if (filters.category) params.category = filters.category;

          const { data } = await api.get<AdminReview[]>('/reviews/admin/', { params });
          set({ adminReviews: data, isLoadingAdmin: false });
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Failed to load reviews';
          set({ error: msg, isLoadingAdmin: false });
        }
      },

      // ── GET /api/reviews/admin/stats/ ─────────────────────────
      fetchReviewStats: async () => {
        try {
          const { data } = await api.get<ReviewStats>('/reviews/admin/stats/');
          set({ reviewStats: data });
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Failed to load stats';
          set({ error: msg });
        }
      },

      // ── PATCH /api/reviews/admin/<pk>/action/ → approve ───────
      approveReview: async (id, approved) => {
        try {
          const { data } = await api.patch<AdminReview>(
            `/reviews/admin/${id}/action/`,
            { is_approved: approved }
          );
          set(state => ({
            adminReviews: state.adminReviews.map(r => r.id === id ? data : r),
          }));
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Failed to update review';
          set({ error: msg });
          throw err;
        }
      },

      // ── PATCH /api/reviews/admin/<pk>/action/ → flag ──────────
      flagReview: async (id, flagged) => {
        try {
          const { data } = await api.patch<AdminReview>(
            `/reviews/admin/${id}/action/`,
            { is_flagged: flagged }
          );
          set(state => ({
            adminReviews: state.adminReviews.map(r => r.id === id ? data : r),
          }));
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Failed to flag review';
          set({ error: msg });
          throw err;
        }
      },

      // ── DELETE /api/reviews/admin/<pk>/delete/ ────────────────
      deleteAdminReview: async (id) => {
        try {
          await api.delete(`/reviews/admin/${id}/delete/`);
          set(state => ({
            adminReviews: state.adminReviews.filter(r => r.id !== id),
          }));
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Failed to delete review';
          set({ error: msg });
          throw err;
        }
      },

      clearError: () => set({ error: null }),
    }),
    { name: 'ReviewStore' }
  )
);