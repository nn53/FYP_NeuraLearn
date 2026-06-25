// src/types/chat.ts

export type UserRole = 'student' | 'admin';

export interface LastMessage {
  id: number;
  content: string;
  has_attachment: boolean;
  sender_username: string;
  sender_role: UserRole;
  timestamp: string;
}

export interface Chat {
  id: number;
  student: number;
  student_username: string;
  // BUG FIX: added student_full_name and student_email — now returned by
  // ChatSerializer so admin sidebar can show real names instead of department
  student_full_name: string;
  student_email: string;
  admin: number;
  admin_username: string;
  department: string;
  semester: number;
  is_closed: boolean;
  last_message: LastMessage | null;
  unread_count: number;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: number;
  chat: number;
  sender: number;
  sender_username: string;
  sender_role: UserRole;
  content: string;
  attachment: string | null;
  attachment_url: string | null;
  original_filename: string;
  is_read: boolean;
  timestamp: string;
  created_at: string;
}

export interface AdminDepartment {
  id: number;
  admin: number;
  admin_username: string;
  department: string;
  created_at: string;
}

export interface StartChatPayload {
  // BUG FIX: department and semester are now optional — resolved from
  // student profile on the backend.  Frontend should send them only as
  // fallback when the profile endpoint says has_profile=false.
  department?: string;
  semester?: number;
  message?: string;
  attachment?: File;
}

export interface StartChatResponse {
  chat: Chat;
  created: boolean;
}

// Returned by GET /api/chat/my-profile/
export interface StudentChatProfile {
  department: string | null;
  semester: number | null;
  has_profile: boolean;
  detail?: string;
}