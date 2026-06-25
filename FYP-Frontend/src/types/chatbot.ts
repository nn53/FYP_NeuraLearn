// src/app/types/chatbot.ts

export type StudentSessionType = 'general' | 'pdf' | 'summary' | 'quiz' | 'flashcard';
export type AdminSessionType   = 'analytics' | 'performance' | 'report' | 'weak_topics' | 'feedback' | 'data_upload';
export type SessionType        = StudentSessionType | AdminSessionType;

export interface ChatMessage {
  id:              number;
  role:            'user' | 'assistant';
  content:         string;
  structured_data: Record<string, unknown> | null;
  input_tokens:    number;
  output_tokens:   number;
  created_at:      string;
  created_by:      string;
  updated_at:      string;
  updated_by:      string;
}

export interface ChatSession {
  id:                  number;
  role:                'student' | 'admin';
  session_type:        SessionType;
  title:               string;
  is_active:           boolean;
  uploaded_file_name:  string;
  message_count:       number;
  last_message:        string | null;
  created_at:          string;
  created_by:          string;
  updated_at:          string;
  updated_by:          string;
}

export interface ChatSessionDetail extends ChatSession {
  messages: ChatMessage[];
}

export interface SendMessageResponse {
  session_id:      number;
  session_title:   string;
  session_type:    SessionType;
  user_message:    ChatMessage;
  reply:           ChatMessage;
  structured_data: Record<string, unknown> | null;
}