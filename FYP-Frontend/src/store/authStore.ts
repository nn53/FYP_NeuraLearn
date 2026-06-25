// src/store/authStore.ts
import { create } from "zustand";
import { persist } from "zustand/middleware";
import api from "../lib/axios";

export interface AuthUser {
  id: number;
  username: string;
  email: string;
  role: "student" | "admin";
}

interface AuthState {
  user: AuthUser | null;
  accessToken: string | null;
  refreshToken: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  // ── Password reset state ──────────────────────────────────────
  isSendingReset:      boolean;
  isResettingPassword: boolean;
  resetEmailSent:      boolean;
  resetSuccess:        boolean;
  tokenValid:          boolean | null;   // null = not checked yet
  resetError:          string | null;

  // ── Auth actions ──────────────────────────────────────────────
  login:      (email: string, password: string) => Promise<void>;
  register:   (username: string, email: string, password: string, role: "student" | "admin") => Promise<void>;
  logout:     () => void;
  setUser:    (user: AuthUser | null) => void;
  setTokens:  (access: string, refresh?: string) => void;
  clearError: () => void;

  // ── Password reset actions ────────────────────────────────────
  forgotPassword:   (email: string) => Promise<boolean>;
  verifyResetToken: (uid: string, token: string) => Promise<boolean>;
  resetPassword:    (uid: string, token: string, newPassword: string, confirmPassword: string) => Promise<boolean>;
  clearResetState:  () => void;
  clearResetError:  () => void;
}

const flattenDRFErrors = (data: any): string => {
  if (!data) return "Something went wrong.";
  if (typeof data === "string") return data;
  if (data.detail) return data.detail;
  return Object.values(data).flat().join(" ");
};

export const useAuthStore = create<AuthState>()(
  persist(
    (set) => ({
      user:            null,
      accessToken:     null,
      refreshToken:    null,
      isAuthenticated: false,
      isLoading:       false,
      error:           null,

      // ── Reset state init ──────────────────────────────────────
      isSendingReset:      false,
      isResettingPassword: false,
      resetEmailSent:      false,
      resetSuccess:        false,
      tokenValid:          null,
      resetError:          null,

      clearError:      () => set({ error: null }),
      clearResetError: () => set({ resetError: null }),

      setUser: (user) => set({ user, isAuthenticated: !!user }),

      setTokens: (access: string, refresh?: string) =>
        set((state) => ({
          accessToken:  access,
          refreshToken: refresh ?? state.refreshToken,
        })),

      // ── Login ─────────────────────────────────────────────────
      login: async (email, password) => {
        set({ isLoading: true, error: null });
        try {
          const { data } = await api.post<{
            access: string;
            refresh: string;
            user: AuthUser;
          }>("/auth/login/", { email, password });

          set({
            accessToken:     data.access,
            refreshToken:    data.refresh,
            user:            data.user,
            isAuthenticated: true,
            isLoading:       false,
            error:           null,
          });
        } catch (err: any) {
          const message = err.response?.data
            ? flattenDRFErrors(err.response.data)
            : "Invalid credentials. Please try again.";
          set({ error: message, isLoading: false });
          throw err;
        }
      },

      // ── Register ──────────────────────────────────────────────
      register: async (username, email, password, role) => {
        set({ isLoading: true, error: null });
        try {
          await api.post("/auth/register/", { username, email, password, role });
          set({ isLoading: false, error: null });
        } catch (err: any) {
          const message = err.response?.data
            ? flattenDRFErrors(err.response.data)
            : "Registration failed. Please try again.";
          set({ error: message, isLoading: false });
          throw err;
        }
      },

      // ── Logout ────────────────────────────────────────────────
      logout: () => {
        set({
          user:            null,
          accessToken:     null,
          refreshToken:    null,
          isAuthenticated: false,
          error:           null,
          isLoading:       false,
        });
      },

      // ── POST /api/auth/forgot-password/ ───────────────────────
      forgotPassword: async (email) => {
        set({ isSendingReset: true, resetError: null });
        try {
          await api.post("/auth/forgot-password/", { email });
          set({ isSendingReset: false, resetEmailSent: true });
          return true;
        } catch (err: any) {
          const msg = err.response?.data
            ? flattenDRFErrors(err.response.data)
            : "Failed to send reset email. Please try again.";
          set({ isSendingReset: false, resetError: msg });
          return false;
        }
      },

      // ── GET /api/auth/reset-password/verify/?uid=&token= ──────
      verifyResetToken: async (uid, token) => {
        set({ tokenValid: null, resetError: null });
        try {
          await api.get("/auth/reset-password/verify/", { params: { uid, token } });
          set({ tokenValid: true });
          return true;
        } catch {
          set({
            tokenValid:  false,
            resetError: "This reset link is invalid or has expired.",
          });
          return false;
        }
      },

      // ── POST /api/auth/reset-password/ ────────────────────────
      resetPassword: async (uid, token, newPassword, confirmPassword) => {
        set({ isResettingPassword: true, resetError: null });
        try {
          await api.post("/auth/reset-password/", {
            uid,
            token,
            new_password:     newPassword,
            confirm_password: confirmPassword,
          });
          set({ isResettingPassword: false, resetSuccess: true });
          return true;
        } catch (err: any) {
          const msg = err.response?.data
            ? flattenDRFErrors(err.response.data)
            : "Failed to reset password. Please try again.";
          set({ isResettingPassword: false, resetError: msg });
          return false;
        }
      },

      // ── Clear reset state (call on component unmount) ─────────
      clearResetState: () =>
        set({
          isSendingReset:      false,
          isResettingPassword: false,
          resetEmailSent:      false,
          resetSuccess:        false,
          tokenValid:          null,
          resetError:          null,
        }),
    }),
    {
      name: "nl-auth",
      // Only persist auth tokens — reset state is ephemeral
      partialize: (state) => ({
        user:            state.user,
        accessToken:     state.accessToken,
        refreshToken:    state.refreshToken,
        isAuthenticated: state.isAuthenticated,
      }),
    }
  )
);

export default useAuthStore;