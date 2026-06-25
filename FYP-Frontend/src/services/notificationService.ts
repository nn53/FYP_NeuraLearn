// src/services/notificationService.ts
import api from '../lib/axios';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface ApiNotification {
  id: number;
  title: string;
  message: string;
  department: string;
  semester: number;
  created_at: string;
  created_by: number;
  created_by_username: string;
  updated_at: string;
  updated_by: number;
  updated_by_username: string;
}

export interface CreateNotificationPayload {
  title: string;
  message: string;
  semester: number;
}

export interface UpdateNotificationPayload {
  title?: string;
  message?: string;
  semester?: number;
}

// ─── Service ──────────────────────────────────────────────────────────────────

export const notificationService = {
  // GET /notification/  — list (auto-scoped by role on backend)
  list: () =>
    api.get<ApiNotification[]>('/notification/'),

  // GET /notification/<pk>/
  get: (id: number) =>
    api.get<ApiNotification>(`/notification/${id}/`),

  // POST /notification/  — admin only; department auto-set on backend
  create: (payload: CreateNotificationPayload) =>
    api.post<ApiNotification>('/notification/', payload),

  // PATCH /notification/<pk>/  — admin creator only
  update: (id: number, payload: UpdateNotificationPayload) =>
    api.patch<ApiNotification>(`/notification/${id}/`, payload),

  // DELETE /notification/<pk>/  — admin creator only
  delete: (id: number) =>
    api.delete(`/notification/${id}/`),
};