// src/types/materials.ts

// ── Shared audit shape (matches every Django model's audit columns) ───────────
export interface AuditFields {
  created_at: string;   // ISO 8601 datetime
  created_by: string;   // username of creator
  updated_at: string;   // ISO 8601 datetime
  updated_by: string;   // username of last updater
}

// ── PDF Material ──────────────────────────────────────────────────────────────
export interface PDFMaterial extends AuditFields {
  pdf_id:        number;
  title:         string;
  description:   string;

  // Cloudinary
  file_url:      string;
  cloudinary_id: string;

  // Vector DB
  is_indexed:    boolean;
  chunk_count:   number;
  pinecone_id:   string;

  // Visibility
  is_public:     boolean;
  upload_date:   string;     // date only: "2025-06-01"

  // Computed by serializer
  uploaded_by:   string;
  uploader_role: "student" | "admin";
  is_own:        boolean;
}

// ── Upload ────────────────────────────────────────────────────────────────────
export interface PDFUploadPayload {
  file:         File;
  title:        string;
  description?: string;
}

// ── AI Query ──────────────────────────────────────────────────────────────────
export interface PDFQueryPayload {
  pdf_title: string;
  question:  string;
}

export interface PDFQueryResponse {
  pdf_id:     number;
  pdf_title:  string;
  question:   string;
  answer:     string;
  tokens:     number;
  latency_ms: number;
}

// ── Query log entry (from history endpoint) ───────────────────────────────────
export interface PDFQueryLogEntry extends AuditFields {
  id:         number;
  pdf_title:  string;
  question:   string;
  answer:     string;
  tokens:     number;
  latency_ms: number;
}

// ── Chat message (local UI state, stored in Zustand) ──────────────────────────
export interface QueryMessage {
  role:      "user" | "assistant";
  content:   string;
  timestamp: string;   // ISO 8601
}