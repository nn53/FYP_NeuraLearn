// src/types/summary.ts

export type SourceType       = 'topic' | 'pdf' | 'file';
export type GenerationStatus = 'pending' | 'done' | 'failed';

// ── Material (student-uploaded PDF) ───────────────────────────────────────

export interface MaterialFile {
  id:          number;
  title:       string;
  file:        string;        // local media URL
  file_type:   string;
  description: string;
  subject:     string;
  semester:    number | string;
  created_at:  string;
}

// ── API response shapes ────────────────────────────────────────────────────

export interface SummaryListItem {
  id:                  number;
  title:               string;
  source_type:         SourceType;
  topic:               string;
  generation_status:   GenerationStatus;
  cloudinary_url:      string;
  vector_chunk_count:  number;
  created_at:          string;
  updated_at:          string;
}

export interface SummaryDetail extends SummaryListItem {
  extra_instructions:   string;
  content:              string;
  key_points:           string[];
  source_material_id:   number | null;
  cloudinary_public_id: string;
  created_by:           string | null;
  updated_by:           string | null;
}

// ── Request payload shapes ─────────────────────────────────────────────────

export interface GenerateFromTopicPayload {
  topic:               string;
  title?:              string;
  extra_instructions?: string;
}

export interface GenerateFromFilePayload {
  upload_file?:        File;
  material_id?:        number;
  title?:              string;
  extra_instructions?: string;
}

export interface RegeneratePayload {
  extra_instructions?: string;
}

export interface RenameSummaryPayload {
  title: string;
}

// ── Vector query ───────────────────────────────────────────────────────────

export interface QueryVectorsPayload {
  question:    string;
  summary_id?: number;
}

export interface QueryVectorsResponse {
  answer:      string;
  chunks_used: number;
}