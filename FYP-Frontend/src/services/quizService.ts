// src/services/quizService.ts
import api from '../lib/axios';

// ─── API Types ────────────────────────────────────────────────────────────────

export interface ApiQuiz {
  id: number;
  title: string;
  description: string;
  department: string;
  semester: number;
  quiz_type: 'manual' | 'doc_import' | 'ai_generated';
  is_private: boolean;
  is_published: boolean;
  time_limit_minutes: number;
  scheduled_start: string | null;
  scheduled_end: string | null;
  is_accepting_attempts: boolean;
  total_questions: number;
  total_marks: number;
  created_at: string;
  created_by_name: string;
}

export interface ApiQuestion {
  id: number;
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_answer?: 'a' | 'b' | 'c' | 'd';
  marks: number;
  order: number;
}

export interface ApiAttempt {
  id: number;
  quiz: number;
  student: number;
  student_username: string;
  started_at: string;
  submitted_at: string | null;
  status: 'in_progress' | 'submitted' | 'timed_out';
  auto_score: number;
  seconds_remaining: number;
  is_expired: boolean;
  attempt_deadline: string;
  answers: { id: number; question: number; selected_option: string; is_correct: boolean }[];
}

export interface ApiResult {
  id: number;
  quiz: number;
  quiz_title: string;
  student: number;
  student_username: string;
  student_email?: string;
  auto_score: number;
  admin_marks: number | null;
  final_score: number | null;
  total_marks: number;
  remarks: string;
  date: string;
}

export interface StartQuizResponse {
  attempt_id: number;
  started_at: string;
  attempt_deadline: string;
  seconds_remaining: number;
  questions: ApiQuestion[];
}

export interface SubmitAnswerPayload {
  question_id: number;
  selected_option: 'a' | 'b' | 'c' | 'd';
}

export interface CreateQuizPayload {
  title: string;
  description?: string;
  department: string;
  semester: number;
  time_limit_minutes: number;
  scheduled_start?: string | null;
  scheduled_end?: string | null;
  is_published: boolean;
  quiz_type?: 'manual' | 'doc_import' | 'ai_generated';
}

export interface CreateQuestionPayload {
  question_text: string;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
  correct_answer: 'a' | 'b' | 'c' | 'd';
  marks?: number;
  order?: number;
}

// ── NEW: student-generate payload ─────────────────────────────────────────────
export interface StudentGeneratePayload {
  material_id: number;
  topic: string;
  num_questions: number;
}

// ── NEW: student quiz history item ────────────────────────────────────────────
export interface StudentQuizHistory {
  id: number;
  title: string;
  source_topic: string;
  source_pdf: string;
  total_questions: number;
  duration_minutes: number;
  created_at: string;
  attempt: {
    id: number;
    status: 'in_progress' | 'submitted' | 'timed_out';
    score: number | null;
    total_marks: number | null;
    percentage: number | null;
    submitted_at: string | null;
  } | null;
}

// ── NEW: material option returned by /materials/student/ ──────────────────────
export interface StudentMaterial {
  id: number;
  title: string;
  original_filename: string;
  subject: string;
  is_indexed: boolean;
  pinecone_id: string;
}

// ─── Quiz CRUD ────────────────────────────────────────────────────────────────

export const quizService = {
  list: (params?: { department?: string; semester?: number }) =>
    api.get<ApiQuiz[]>('/quiz/', { params }),

  get: (id: number) =>
    api.get<ApiQuiz>(`/quiz/${id}/`),

  create: (payload: CreateQuizPayload) =>
    api.post<ApiQuiz>('/quiz/', payload),

  update: (id: number, payload: Partial<CreateQuizPayload>) =>
    api.patch<ApiQuiz>(`/quiz/${id}/`, payload),

  delete: (id: number) =>
    api.delete(`/quiz/${id}/`),

  togglePublish: (id: number) =>
    api.patch<{ is_published: boolean }>(`/quiz/${id}/publish/`),
};

// ─── Questions ────────────────────────────────────────────────────────────────

export const questionService = {
  list: (quizId: number) =>
    api.get<ApiQuestion[]>(`/quiz/${quizId}/questions/`),

  create: (quizId: number, payload: CreateQuestionPayload) =>
    api.post<ApiQuestion>(`/quiz/${quizId}/questions/`, payload),

  update: (quizId: number, questionId: number, payload: Partial<CreateQuestionPayload>) =>
    api.patch<ApiQuestion>(`/quiz/${quizId}/questions/${questionId}/`, payload),

  delete: (quizId: number, questionId: number) =>
    api.delete(`/quiz/${quizId}/questions/${questionId}/`),
};

// ─── Student Quiz Flow ────────────────────────────────────────────────────────

export const studentQuizService = {
  start: (quizId: number) =>
    api.post<StartQuizResponse>(`/quiz/${quizId}/start/`),

  submit: (quizId: number, answers: SubmitAnswerPayload[]) =>
    api.post<{ detail: string; auto_score: number; total_marks: number; result_id: number }>(
      `/quiz/${quizId}/submit/`,
      { answers },
    ),

  myResults: () =>
    api.get<ApiResult[]>('/quiz/my-results/'),

  quizResult: (quizId: number) =>
    api.get<ApiResult[]>(`/quiz/${quizId}/results/`),

  // ── NEW: generate AI quiz from own indexed PDF ──────────────────────────────
  // Body is JSON (material_id + topic + num_questions), not FormData
  studentGenerate: (payload: StudentGeneratePayload) =>
    api.post<{ quiz: ApiQuiz; attempt: StartQuizResponse }>(
      '/quiz/student-generate/',
      payload,
    ),

  // ── NEW: fetch this student's AI quiz history ───────────────────────────────
  studentHistory: () =>
    api.get<StudentQuizHistory[]>('/quiz/student-history/'),

  // ── NEW: fetch student's own indexed materials for the PDF selector ─────────
  myMaterials: () =>
    api.get<StudentMaterial[]>('/materials/'),

  // Keep for admin use
  generateAI: (formData: FormData) =>
    api.post<{ detail: string; quiz: ApiQuiz }>(
      '/quiz/generate-ai/',
      formData,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    ),
};

// ─── Admin Results & Marks ────────────────────────────────────────────────────

export const adminResultService = {
  attempts: (quizId: number) =>
    api.get<ApiAttempt[]>(`/quiz/${quizId}/attempts/`),

  results: (quizId: number) =>
    api.get<ApiResult[]>(`/quiz/${quizId}/results/`),

  setMarks: (resultId: number, admin_marks: number, remarks?: string) =>
    api.patch<ApiResult>(`/quiz/results/${resultId}/marks/`, { admin_marks, remarks }),

  bulkMarks: (quizId: number, csvFile: File) => {
    const form = new FormData();
    form.append('file', csvFile);
    return api.post<{ updated: string[]; skipped: { username: string; reason: string }[] }>(
      `/quiz/${quizId}/bulk-marks/`,
      form,
      { headers: { 'Content-Type': 'multipart/form-data' } },
    );
  },

  importDocument: (quizId: number, document: File, num_questions = 10) => {
    const form = new FormData();
    form.append('document', document);
    form.append('num_questions', String(num_questions));
    return api.post(`/quiz/${quizId}/import-document/`, form, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
  },
};