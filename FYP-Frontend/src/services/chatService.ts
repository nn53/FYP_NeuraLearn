// src/services/chatService.ts
import api from '../lib/axios';
import type {
  AdminDepartment,
  Chat,
  Message,
  StartChatPayload,
  StartChatResponse,
  StudentChatProfile,
} from './../types/chat';

// ─── Student profile (auto-fills dept/semester) ───────────────────────────────

/**
 * BUG FIX: new endpoint so StartChatForm can read the student's
 * admin-assigned department and semester instead of letting them
 * pick any department from a hardcoded dropdown.
 */
export const fetchStudentChatProfile = () =>
  api.get<StudentChatProfile>('/chat/my-profile/');

// ─── Chats ────────────────────────────────────────────────────────────────────

export const fetchChats = (params?: { semester?: number; department?: string }) =>
  api.get<Chat[]>('/chat/', { params });

export const fetchChatById = (chatId: number) =>
  api.get<Chat>(`/chat/${chatId}/`);

export const updateChat = (chatId: number, data: Partial<Pick<Chat, 'is_closed'>>) =>
  api.patch<Chat>(`/chat/${chatId}/`, data);

// ─── Start Chat (student) ─────────────────────────────────────────────────────

export const startChat = (payload: StartChatPayload) => {
  const form = new FormData();
  // Only append dept/semester if provided (profile-less fallback)
  if (payload.department) form.append('department', payload.department);
  if (payload.semester)   form.append('semester', String(payload.semester));
  if (payload.message?.trim()) form.append('message', payload.message.trim());
  if (payload.attachment)      form.append('attachment', payload.attachment);
  return api.post<StartChatResponse>('/chat/start/', form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

// ─── Messages ─────────────────────────────────────────────────────────────────

export const fetchMessages = (chatId: number) =>
  api.get<Message[]>(`/chat/${chatId}/messages/`);

export const sendMessage = (
  chatId: number,
  payload: { content?: string; attachment?: File },
) => {
  const form = new FormData();
  if (payload.content)    form.append('content', payload.content);
  if (payload.attachment) form.append('attachment', payload.attachment);
  return api.post<Message>(`/chat/${chatId}/messages/`, form, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
};

export const editMessage = (messageId: number, content: string) =>
  api.patch<Message>(`/chat/messages/${messageId}/`, { content });

export const deleteMessage = (messageId: number) =>
  api.delete(`/chat/messages/${messageId}/`);

// ─── Read / Unread ────────────────────────────────────────────────────────────

export const markChatRead = (chatId: number) =>
  api.post<{ marked_read: number }>(`/chat/${chatId}/read/`);

export const fetchUnreadCount = () =>
  api.get<{ total_unread: number }>('/chat/unread/');

// ─── Admin Departments ────────────────────────────────────────────────────────

export const fetchAdminDepartments = () =>
  api.get<AdminDepartment[]>('/chat/admin-departments/');

export const addAdminDepartment = (department: string) =>
  api.post<AdminDepartment>('/chat/admin-departments/', { department });

export const removeAdminDepartment = (pk: number) =>
  api.delete(`/chat/admin-departments/${pk}/`);