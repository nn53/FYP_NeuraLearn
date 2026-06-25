// src/app/types/savedContent.ts

export type ContentType = "summary" | "video";

export interface SummaryDetail {
  type: "summary";
  id: number;
  content: string;
  pdf_id: number;
}

export interface VideoDetail {
  type: "video";
  id: number;
  title: string;
  link: string;
  related_topic: string;
}

export type ContentDetail = SummaryDetail | VideoDetail;

export interface SavedContentItem {
  id: number;
  user: number;
  content_type: ContentType;
  content_id: number;
  content_detail: ContentDetail | null;
  saved_at: string;
  saved_by: string;
  created_at: string;
  created_by: string;
  updated_at: string;
  updated_by: string;
}

export interface SavePayload {
  content_type: ContentType;
  content_id: number;
}

export interface UnsaveByContentPayload {
  content_type: ContentType;
  content_id: number;
}