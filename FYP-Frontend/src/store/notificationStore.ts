// src/store/notificationStore.ts
import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import {
  ApiNotification,
  CreateNotificationPayload,
  notificationService,
  UpdateNotificationPayload,
} from '../services/notificationService';

// ─── State ────────────────────────────────────────────────────────────────────

interface NotificationState {
  notifications: ApiNotification[];
  isLoading: boolean;
  error: string | null;
  isSaving: boolean;
  saveError: string | null;
}

interface NotificationActions {
  fetchNotifications: () => Promise<void>;
  createNotification: (payload: CreateNotificationPayload) => Promise<ApiNotification>;
  updateNotification: (id: number, payload: UpdateNotificationPayload) => Promise<void>;
  deleteNotification: (id: number) => Promise<void>;
  resetErrors: () => void;
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const useNotificationStore = create<NotificationState & NotificationActions>()(
  devtools(
    (set) => ({
      notifications: [],
      isLoading: false,
      error: null,
      isSaving: false,
      saveError: null,

      // ── fetchNotifications ────────────────────────────────────────────
      fetchNotifications: async () => {
        set({ isLoading: true, error: null });
        try {
          const { data } = await notificationService.list();
          set({ notifications: data });
        } catch {
          set({ error: 'Failed to load notifications.' });
        } finally {
          set({ isLoading: false });
        }
      },

      // ── createNotification ────────────────────────────────────────────
      createNotification: async (payload) => {
        set({ isSaving: true, saveError: null });
        try {
          const { data } = await notificationService.create(payload);
          set((s) => ({ notifications: [data, ...s.notifications] }));
          return data;
        } catch (err: any) {
          const msg =
            err.response?.data?.detail ||
            Object.values(err.response?.data ?? {}).flat().join(' ') ||
            'Failed to send notification.';
          set({ saveError: msg });
          throw err;
        } finally {
          set({ isSaving: false });
        }
      },

      // ── updateNotification ────────────────────────────────────────────
      updateNotification: async (id, payload) => {
        set({ isSaving: true, saveError: null });
        try {
          const { data } = await notificationService.update(id, payload);
          set((s) => ({
            notifications: s.notifications.map((n) => (n.id === id ? data : n)),
          }));
        } catch (err: any) {
          const msg =
            err.response?.data?.detail ||
            Object.values(err.response?.data ?? {}).flat().join(' ') ||
            'Failed to update notification.';
          set({ saveError: msg });
          throw err;
        } finally {
          set({ isSaving: false });
        }
      },

      // ── deleteNotification ────────────────────────────────────────────
      deleteNotification: async (id) => {
        await notificationService.delete(id);
        set((s) => ({
          notifications: s.notifications.filter((n) => n.id !== id),
        }));
      },

      resetErrors: () => set({ error: null, saveError: null }),
    }),
    { name: 'NotificationStore' },
  ),
);