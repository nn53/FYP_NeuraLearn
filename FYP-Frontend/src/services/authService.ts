// src/services/authService.ts
import api from "../lib/axios";

export interface RegisterPayload {
  username: string;
  email: string;
  password: string;
  role?: "student" | "admin";
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface AuthUser {
  id: number;
  username: string;
  email: string;
  role: "student" | "admin";
}

export interface AuthResponse {
  access: string;
  refresh: string;
  user: AuthUser;
}

// ── Register ─────────────────────────────────────────────────
export const register = async (
  payload: RegisterPayload
): Promise<AuthUser> => {
  const { data } = await api.post<AuthUser>("/auth/register/", payload);
  return data;
};

// ── Login ────────────────────────────────────────────────────
let loginInProgress = false;

export const login = async (payload: LoginPayload): Promise<AuthResponse> => {
  if (loginInProgress) {
    return Promise.reject(new Error("Login already in progress"));
  }

  loginInProgress = true;

  try {
    // ✅ POST to correct endpoint, no manual localStorage
    const { data } = await api.post<AuthResponse>("/auth/login/", payload);
    return data;
  } catch (error: any) {
    throw error;
  } finally {
    loginInProgress = false;
  }
};

// ── Get current user from API ────────────────────────────────
export const getMe = async (): Promise<AuthUser> => {
  // ✅ Token is attached automatically by axios interceptor
  // No manual localStorage.getItem needed
  const { useAuthStore } = await import("../store/authStore");
  const token = useAuthStore.getState().accessToken;

  if (!token) throw new Error("No access token found");

  const payload = JSON.parse(atob(token.split(".")[1]));
  const { data } = await api.get<AuthUser>(`/users/${payload.user_id}/`);
  return data;
};

// ── Logout ───────────────────────────────────────────────────
// ✅ Just call store logout — no localStorage to clear
export const logout = async (): Promise<void> => {
  const { useAuthStore } = await import("../store/authStore");
  useAuthStore.getState().logout();
};