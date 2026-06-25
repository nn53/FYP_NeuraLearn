// src/app/types/review.ts

export type ReviewCategory =
  | 'platform'
  | 'content'
  | 'ai'
  | 'quizzes'
  | 'interface'
  | 'other';

// ── Student-facing ────────────────────────────────────────────────
export interface StudentReview {
  id:          number;
  rating:      number;
  category:    ReviewCategory;
  feedback:    string;
  is_approved: boolean;
  created_at:  string;
  created_by:  string;
  updated_at:  string;
  updated_by:  string;
}

export interface SubmitReviewPayload {
  rating:    number;
  category:  ReviewCategory;
  feedback:  string;
}

// ── Admin-facing (no student identity) ───────────────────────────
export interface AdminReview {
  id:           number;
  anonymous_id: string;   // "Student #A4F2"
  rating:       number;
  rating_label: string;   // "⭐⭐⭐⭐"
  category:     ReviewCategory;
  feedback:     string;
  is_approved:  boolean;
  is_flagged:   boolean;
  created_at:   string;
  created_by:   string;
  updated_at:   string;
  updated_by:   string;
}

export interface ReviewStats {
  total:              number;
  approved:           number;
  flagged:            number;
  pending:            number;
  avg_rating:         number;
  rating_breakdown:   Record<string, number>;   // { "1": 2, "2": 3, ... "5": 18 }
  category_breakdown: Record<string, number>;
}