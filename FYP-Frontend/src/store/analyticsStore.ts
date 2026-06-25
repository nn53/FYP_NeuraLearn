// src/app/store/analyticsStore.ts

import { create } from 'zustand';
import { devtools } from 'zustand/middleware';
import api from '../lib/axios';
import type {
  StudentDashboardStats,
  AdminDashboardStats,
  StudentListResponse,
  QuizPerformanceData,
  ActivityLog,
  LogActivityPayload,
  StudySession,
  PerformanceSnapshot,
} from '../types/analytics';

interface AnalyticsState {
  // ── Student data ──────────────────────────────────────────────
  studentStats:    StudentDashboardStats | null;
  quizPerformance: QuizPerformanceData | null;
  activities:      ActivityLog[];
  snapshots:       PerformanceSnapshot[];
  activeSession:   StudySession | null;

  // ── Admin data ────────────────────────────────────────────────
  adminStats:      AdminDashboardStats | null;
  studentList:     StudentListResponse | null;

  // ── Loading flags ─────────────────────────────────────────────
  isLoadingStudent:  boolean;
  isLoadingAdmin:    boolean;
  isLoadingActivities: boolean;
  isLoadingSnapshots:  boolean;
  error: string | null;

  // ── Student actions ───────────────────────────────────────────
  fetchStudentDashboard:  () => Promise<void>;
  fetchQuizPerformance:   () => Promise<void>;
  fetchActivities:        (type?: string, days?: number) => Promise<void>;
  fetchSnapshots:         (days?: number) => Promise<void>;
  logActivity:            (payload: LogActivityPayload) => Promise<void>;

  // ── Session actions (shared) ──────────────────────────────────
  startSession:   () => Promise<StudySession | null>;
  sendHeartbeat:  (sessionId: number) => Promise<void>;
  endSession:     (sessionId: number) => Promise<void>;

  // ── Admin actions ─────────────────────────────────────────────
  fetchAdminDashboard: () => Promise<void>;
  fetchStudentList:    (search?: string, orderBy?: string) => Promise<void>;

  clearError: () => void;
}

export const useAnalyticsStore = create<AnalyticsState>()(
  devtools(
    (set) => ({
      // ── Initial state ─────────────────────────────────────────
      studentStats:      null,
      quizPerformance:   null,
      activities:        [],
      snapshots:         [],
      activeSession:     null,
      adminStats:        null,
      studentList:       null,
      isLoadingStudent:  false,
      isLoadingAdmin:    false,
      isLoadingActivities: false,
      isLoadingSnapshots:  false,
      error: null,

      // ── GET /api/analytics/student/dashboard/ ─────────────────
      fetchStudentDashboard: async () => {
        set({ isLoadingStudent: true, error: null });
        try {
          const { data } = await api.get<StudentDashboardStats>(
            '/analytics/student/dashboard/'
          );
          set({ studentStats: data, isLoadingStudent: false });
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Failed to load student stats';
          set({ error: msg, isLoadingStudent: false });
        }
      },

      // ── GET /api/analytics/student/quiz-performance/ ──────────
      fetchQuizPerformance: async () => {
        try {
          const { data } = await api.get<QuizPerformanceData>(
            '/analytics/student/quiz-performance/'
          );
          set({ quizPerformance: data });
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Failed to load quiz performance';
          set({ error: msg });
        }
      },

      // ── GET /api/analytics/activity/ ─────────────────────────
      fetchActivities: async (type, days) => {
        set({ isLoadingActivities: true, error: null });
        try {
          const params: Record<string, string> = {};
          if (type) params.type = type;
          if (days) params.days = String(days);
          const { data } = await api.get<ActivityLog[]>('/analytics/activity/', { params });
          set({ activities: data, isLoadingActivities: false });
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Failed to load activities';
          set({ error: msg, isLoadingActivities: false });
        }
      },

      // ── GET /api/analytics/student/snapshots/ ────────────────
      fetchSnapshots: async (days = 30) => {
        set({ isLoadingSnapshots: true, error: null });
        try {
          const { data } = await api.get<PerformanceSnapshot[]>(
            '/analytics/student/snapshots/',
            { params: { days } }
          );
          set({ snapshots: data, isLoadingSnapshots: false });
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Failed to load snapshots';
          set({ error: msg, isLoadingSnapshots: false });
        }
      },

      // ── POST /api/analytics/activity/ ────────────────────────
      logActivity: async (payload) => {
        try {
          await api.post('/analytics/activity/', payload);
        } catch {
          // Silent — logging must never break the UI
        }
      },

      // ── POST /api/analytics/sessions/start/ ──────────────────
      startSession: async () => {
        try {
          const { data } = await api.post<StudySession>('/analytics/sessions/start/');
          set({ activeSession: data });
          return data;
        } catch {
          return null;
        }
      },

      // ── POST /api/analytics/sessions/heartbeat/ ──────────────
      sendHeartbeat: async (sessionId) => {
        try {
          await api.post('/analytics/sessions/heartbeat/', { session_id: sessionId });
        } catch {
          // Silent
        }
      },

      // ── POST /api/analytics/sessions/end/ ────────────────────
      endSession: async (sessionId) => {
        try {
          await api.post('/analytics/sessions/end/', { session_id: sessionId });
          set({ activeSession: null });
        } catch {
          // Silent
        }
      },

      // ── GET /api/analytics/admin/dashboard/ ──────────────────
      fetchAdminDashboard: async () => {
        set({ isLoadingAdmin: true, error: null });
        try {
          const { data } = await api.get<AdminDashboardStats>(
            '/analytics/admin/dashboard/'
          );
          set({ adminStats: data, isLoadingAdmin: false });
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Failed to load admin stats';
          set({ error: msg, isLoadingAdmin: false });
        }
      },

      // ── GET /api/analytics/admin/students/ ───────────────────
      fetchStudentList: async (search = '', orderBy = 'username') => {
        try {
          const { data } = await api.get<StudentListResponse>(
            '/analytics/admin/students/',
            { params: { search, order_by: orderBy } }
          );
          set({ studentList: data });
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : 'Failed to load student list';
          set({ error: msg });
        }
      },

      clearError: () => set({ error: null }),
    }),
    { name: 'AnalyticsStore' }
  )
);