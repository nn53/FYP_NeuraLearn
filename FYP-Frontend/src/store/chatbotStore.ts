// src/app/store/chatbotStore.ts
import { create } from "zustand";
import { devtools } from "zustand/middleware";
import api from "../lib/axios";
import type {
  ChatSession,
  ChatSessionDetail,
  ChatMessage,
  SendMessageResponse,
  StudentSessionType,
  AdminSessionType,
} from "../types/chatbot";

interface ChatbotState {
  sessions: ChatSession[];
  activeSession: ChatSessionDetail | null;
  isLoadingSessions: boolean;
  isLoadingMessages: boolean;
  isSending: boolean;
  error: string | null;

  fetchSessions: () => Promise<void>;
  loadSession: (sessionId: number) => Promise<void>;
  createSession: (title?: string, sessionType?: string) => Promise<ChatSession | null>;
  deleteSession: (sessionId: number) => Promise<void>;
  clearSession: (sessionId: number) => Promise<void>;
  resetActive: () => void;
  clearError: () => void;

  studentSend: (payload: {
    message: string;
    sessionId?: number;
    sessionType?: StudentSessionType;
    pdfId?: number;
  }) => Promise<SendMessageResponse | null>;

  adminSend: (payload: {
    message: string;
    sessionId?: number;
    sessionType?: AdminSessionType;
  }) => Promise<SendMessageResponse | null>;

  adminUploadFile: (payload: {
    message: string;
    file: File;
    sessionId?: number;
  }) => Promise<SendMessageResponse | null>;

  adminGenerateReport: (sessionId?: number) => Promise<SendMessageResponse | null>;
}

function appendMessages(
  state: ChatbotState,
  data: SendMessageResponse,
): Partial<ChatbotState> {
  const current = state.activeSession;

  const base: ChatSessionDetail = current ?? {
    id: data.session_id,
    title: data.session_title,
    role: "student",
    session_type: data.session_type,
    is_active: true,
    uploaded_file_name: "",
    message_count: 0,
    last_message: null,
    created_at: new Date().toISOString(),
    created_by: "",
    updated_at: new Date().toISOString(),
    updated_by: "",
    messages: [],
  };

  const updatedMessages: ChatMessage[] = [
    ...base.messages,
    data.user_message,
    data.reply,
  ];

  const updatedSession: ChatSessionDetail = {
    ...base,
    id: data.session_id,
    title: data.session_title,
    session_type: data.session_type,
    message_count: updatedMessages.length,
    last_message: data.reply.content.slice(0, 120),
    messages: updatedMessages,
  };

  const inList = state.sessions.some((s) => s.id === data.session_id);
  const sessions = inList
    ? state.sessions.map((s) =>
        s.id === data.session_id
          ? {
              ...s,
              title: data.session_title,
              message_count: updatedMessages.length,
              last_message: data.reply.content.slice(0, 120),
            }
          : s,
      )
    : [
        {
          id: data.session_id,
          title: data.session_title,
          role: base.role,
          session_type: data.session_type,
          is_active: true,
          uploaded_file_name: base.uploaded_file_name,
          message_count: updatedMessages.length,
          last_message: data.reply.content.slice(0, 120),
          created_at: new Date().toISOString(),
          created_by: "",
          updated_at: new Date().toISOString(),
          updated_by: "",
        } as ChatSession,
        ...state.sessions,
      ];

  return { activeSession: updatedSession, sessions, isSending: false };
}

export const useChatbotStore = create<ChatbotState>()(
  devtools(
    (set) => ({
      sessions: [],
      activeSession: null,
      isLoadingSessions: false,
      isLoadingMessages: false,
      isSending: false,
      error: null,

      fetchSessions: async () => {
        set({ isLoadingSessions: true, error: null });
        try {
          const { data } = await api.get<ChatSession[]>("/chatbot/sessions/");
          set({ sessions: data, isLoadingSessions: false });
        } catch (err: unknown) {
          set({
            error: err instanceof Error ? err.message : "Failed",
            isLoadingSessions: false,
          });
        }
      },

      loadSession: async (sessionId) => {
        set({ isLoadingMessages: true, error: null });
        try {
          const { data } = await api.get<ChatSessionDetail>(
            `/chatbot/sessions/${sessionId}/`,
          );
          set({ activeSession: data, isLoadingMessages: false });
        } catch (err: unknown) {
          set({
            error: err instanceof Error ? err.message : "Failed",
            isLoadingMessages: false,
          });
        }
      },

      createSession: async (title = "", sessionType = "general") => {
        try {
          const { data } = await api.post<ChatSession>("/chatbot/sessions/", {
            title,
            session_type: sessionType,
          });
          set((state) => ({
            sessions: [data, ...state.sessions],
            activeSession: { ...data, messages: [] },
          }));
          return data;
        } catch (err: unknown) {
          set({ error: err instanceof Error ? err.message : "Failed" });
          return null;
        }
      },

      deleteSession: async (sessionId) => {
        try {
          await api.delete(`/chatbot/sessions/${sessionId}/`);
          set((state) => ({
            sessions: state.sessions.filter((s) => s.id !== sessionId),
            activeSession:
              state.activeSession?.id === sessionId ? null : state.activeSession,
          }));
        } catch (err: unknown) {
          set({ error: err instanceof Error ? err.message : "Failed" });
          throw err;
        }
      },

      clearSession: async (sessionId) => {
        try {
          await api.delete(`/chatbot/sessions/${sessionId}/clear/`);
          set((state) => ({
            activeSession:
              state.activeSession?.id === sessionId
                ? { ...state.activeSession, messages: [], title: "" }
                : state.activeSession,
          }));
        } catch (err: unknown) {
          set({ error: err instanceof Error ? err.message : "Failed" });
          throw err;
        }
      },

      studentSend: async ({
        message,
        sessionId,
        sessionType = "general",
        pdfId,
      }) => {
        set({ isSending: true, error: null });
        try {
          const body: Record<string, unknown> = {
            message,
            session_type: sessionType,
          };

          // Only add session_id when it's a real number — never send null/undefined
          if (typeof sessionId === "number") {
            body.session_id = sessionId;
          }

          // Only add pdf_id when it's a real number — never send null/undefined
          // parseInt ensures it's always an integer, not a string
          if (typeof pdfId === "number") {
            body.pdf_id = parseInt(String(pdfId), 10);
          }

          const { data } = await api.post<SendMessageResponse>(
            "/chatbot/student/send/",
            body,
            { headers: { "Content-Type": "application/json" } },
          );
          set((state) => appendMessages(state, data));
          return data;
        } catch (err: unknown) {
          const msg =
            err instanceof Error ? err.message : "Failed to send message";
          set({ error: msg, isSending: false });
          return null;
        }
      },

      adminSend: async ({ message, sessionId, sessionType = "analytics" }) => {
        set({ isSending: true, error: null });
        try {
          const body: Record<string, unknown> = {
            message,
            session_type: sessionType,
          };
          if (typeof sessionId === "number") body.session_id = sessionId;

          const { data } = await api.post<SendMessageResponse>(
            "/chatbot/admin/send/",
            body,
          );
          set((state) => appendMessages(state, data));
          return data;
        } catch (err: unknown) {
          const msg =
            err instanceof Error ? err.message : "Failed to send message";
          set({ error: msg, isSending: false });
          return null;
        }
      },

      adminUploadFile: async ({ message, file, sessionId }) => {
        set({ isSending: true, error: null });
        try {
          const form = new FormData();
          form.append("file", file);
          form.append("message", message);
          if (typeof sessionId === "number")
            form.append("session_id", String(sessionId));

          const { data } = await api.post<SendMessageResponse>(
            "/chatbot/admin/upload/",
            form,
            { headers: { "Content-Type": "multipart/form-data" } },
          );
          set((state) => appendMessages(state, data));
          return data;
        } catch (err: unknown) {
          const msg =
            err instanceof Error ? err.message : "Failed to upload file";
          set({ error: msg, isSending: false });
          return null;
        }
      },

      adminGenerateReport: async (sessionId) => {
        set({ isSending: true, error: null });
        try {
          const body: Record<string, unknown> = {};
          if (typeof sessionId === "number") body.session_id = sessionId;

          const { data } = await api.post<SendMessageResponse>(
            "/chatbot/admin/report/",
            body,
          );
          set((state) => appendMessages(state, data));
          return data;
        } catch (err: unknown) {
          const msg =
            err instanceof Error ? err.message : "Failed to generate report";
          set({ error: msg, isSending: false });
          return null;
        }
      },

      resetActive: () => set({ activeSession: null }),
      clearError: () => set({ error: null }),
    }),
    { name: "ChatbotStore" },
  ),
);