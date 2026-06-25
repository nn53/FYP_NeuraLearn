// src/store/quizStore.ts
import { create } from "zustand";
import { devtools } from "zustand/middleware";
import {
  adminResultService,
  ApiAttempt,
  ApiQuestion,
  ApiQuiz,
  ApiResult,
  CreateQuestionPayload,
  CreateQuizPayload,
  questionService,
  quizService,
  StartQuizResponse,
  studentQuizService,
  StudentGeneratePayload,
  StudentQuizHistory,
  StudentMaterial,
  SubmitAnswerPayload,
} from "../services/quizService";

// ─── State shape ──────────────────────────────────────────────────────────────

interface QuizState {
  quizzes: ApiQuiz[];
  quizzesLoading: boolean;
  quizzesError: string | null;

  adminQuestions: ApiQuestion[];
  questionsLoading: boolean;

  adminResults: ApiResult[];
  adminAttempts: ApiAttempt[];
  resultsLoading: boolean;

  activeSession: StartQuizResponse | null;
  sessionLoading: boolean;
  sessionError: string | null;
  secondsRemaining: number;
  isSubmitting: boolean;
  submitResult: {
    auto_score: number;
    total_marks: number;
    result_id: number;
  } | null;

  myResults: ApiResult[];
  myResultsLoading: boolean;

  isGenerating: boolean;
  generateError: string | null;

  // NEW state fields
  myMaterials: StudentMaterial[];
  myMaterialsLoading: boolean;
  studentHistory: StudentQuizHistory[];
  studentHistoryLoading: boolean;
}

interface QuizActions {
  fetchQuizzes: (params?: {
    department?: string;
    semester?: number;
  }) => Promise<void>;

  createQuiz: (
    payload: CreateQuizPayload,
    questions: CreateQuestionPayload[],
  ) => Promise<ApiQuiz>;
  updateQuiz: (
    id: number,
    payload: Partial<CreateQuizPayload>,
    questions: CreateQuestionPayload[],
    existingQuestionIds: number[],
  ) => Promise<void>;
  deleteQuiz: (id: number) => Promise<void>;
  togglePublish: (id: number) => Promise<void>;
  fetchAdminQuestions: (quizId: number) => Promise<void>;

  fetchResults: (quizId: number) => Promise<void>;
  fetchAttempts: (quizId: number) => Promise<void>;
  setAdminMarks: (
    resultId: number,
    marks: number,
    remarks?: string,
  ) => Promise<void>;

  startQuiz: (quizId: number) => Promise<StartQuizResponse>;
  submitQuiz: (quizId: number, answers: SubmitAnswerPayload[]) => Promise<void>;
  tickTimer: () => void;
  clearSession: () => void;

  fetchMyResults: () => Promise<void>;

  generateAIQuiz: (formData: FormData) => Promise<ApiQuiz>;

  // NEW actions
  fetchMyMaterials: () => Promise<void>;
  studentGenerateQuiz: (
    payload: StudentGeneratePayload,
  ) => Promise<{ quiz: ApiQuiz; attempt: StartQuizResponse }>;
  fetchStudentHistory: () => Promise<void>;

  resetErrors: () => void;
}

// ─── Store ────────────────────────────────────────────────────────────────────

export const useQuizStore = create<QuizState & QuizActions>()(
  devtools(
    (set, get) => ({
      // ── Initial state ───────────────────────────────────────────────────────
      quizzes: [],
      quizzesLoading: false,
      quizzesError: null,

      adminQuestions: [],
      questionsLoading: false,

      adminResults: [],
      adminAttempts: [],
      resultsLoading: false,

      activeSession: null,
      sessionLoading: false,
      sessionError: null,
      secondsRemaining: 0,
      isSubmitting: false,
      submitResult: null,

      myResults: [],
      myResultsLoading: false,

      isGenerating: false,
      generateError: null,

      // NEW initial state
      myMaterials: [],
      myMaterialsLoading: false,
      studentHistory: [],
      studentHistoryLoading: false,

      // ── fetchQuizzes ────────────────────────────────────────────────────────
      fetchQuizzes: async (params) => {
        set({ quizzesLoading: true, quizzesError: null });
        try {
          const { data } = await quizService.list(params);
          set({ quizzes: data });
        } catch {
          set({ quizzesError: "Failed to load quizzes." });
        } finally {
          set({ quizzesLoading: false });
        }
      },

      // ── createQuiz ──────────────────────────────────────────────────────────
      createQuiz: async (payload, questions) => {
        const { data: quiz } = await quizService.create(payload);
        for (let i = 0; i < questions.length; i++) {
          await questionService.create(quiz.id, {
            ...questions[i],
            order: i + 1,
          });
        }
        await get().fetchQuizzes();
        return quiz;
      },

      // ── updateQuiz ──────────────────────────────────────────────────────────
      updateQuiz: async (id, payload, newQuestions, existingIds) => {
        await quizService.update(id, payload);
        const { adminQuestions } = get();
        const incomingIds = new Set(existingIds);
        for (const q of adminQuestions) {
          if (!incomingIds.has(q.id)) {
            await questionService.delete(id, q.id);
          }
        }
        for (let i = 0; i < newQuestions.length; i++) {
          const q = newQuestions[i];
          const existingId = existingIds[i];
          if (existingId) {
            await questionService.update(id, existingId, {
              ...q,
              order: i + 1,
            });
          } else {
            await questionService.create(id, { ...q, order: i + 1 });
          }
        }
        await get().fetchQuizzes();
      },

      // ── deleteQuiz ──────────────────────────────────────────────────────────
      deleteQuiz: async (id) => {
        await quizService.delete(id);
        set((s) => ({ quizzes: s.quizzes.filter((q) => q.id !== id) }));
      },

      // ── togglePublish ───────────────────────────────────────────────────────
      togglePublish: async (id) => {
        const { data } = await quizService.togglePublish(id);
        set((s) => ({
          quizzes: s.quizzes.map((q) =>
            q.id === id ? { ...q, is_published: data.is_published } : q,
          ),
        }));
      },

      // ── fetchAdminQuestions ─────────────────────────────────────────────────
      fetchAdminQuestions: async (quizId) => {
        set({ questionsLoading: true });
        try {
          const { data } = await questionService.list(quizId);
          set({ adminQuestions: data });
        } finally {
          set({ questionsLoading: false });
        }
      },

      // ── fetchResults ────────────────────────────────────────────────────────
      fetchResults: async (quizId) => {
        set({ resultsLoading: true });
        try {
          const { data } = await adminResultService.results(quizId);
          set({ adminResults: data });
        } finally {
          set({ resultsLoading: false });
        }
      },

      // ── fetchAttempts ───────────────────────────────────────────────────────
      fetchAttempts: async (quizId) => {
        const { data } = await adminResultService.attempts(quizId);
        set({ adminAttempts: data });
      },

      // ── setAdminMarks ───────────────────────────────────────────────────────
      setAdminMarks: async (resultId, marks, remarks) => {
        const { data } = await adminResultService.setMarks(
          resultId,
          marks,
          remarks,
        );
        set((s) => ({
          adminResults: s.adminResults.map((r) =>
            r.id === resultId ? data : r,
          ),
        }));
      },

      // ── startQuiz ───────────────────────────────────────────────────────────
      startQuiz: async (quizId) => {
        set({ sessionLoading: true, sessionError: null, submitResult: null });
        try {
          const { data } = await studentQuizService.start(quizId);
          set({
            activeSession: data,
            secondsRemaining: data.seconds_remaining,
          });
          return data;
        } catch (err: any) {
          const msg = err.response?.data?.detail || "Failed to start quiz.";
          set({ sessionError: msg });
          throw err;
        } finally {
          set({ sessionLoading: false });
        }
      },

      // ── submitQuiz ──────────────────────────────────────────────────────────
      submitQuiz: async (quizId, answers) => {
        set({ isSubmitting: true });
        try {
          const { data } = await studentQuizService.submit(quizId, answers);
          set({ submitResult: data, activeSession: null });
        } finally {
          set({ isSubmitting: false });
        }
      },

      tickTimer: () =>
        set((s) => ({ secondsRemaining: Math.max(0, s.secondsRemaining - 1) })),

      clearSession: () =>
        set({
          activeSession: null,
          secondsRemaining: 0,
          submitResult: null,
          sessionError: null,
        }),

      // ── fetchMyResults ──────────────────────────────────────────────────────
      fetchMyResults: async () => {
        set({ myResultsLoading: true });
        try {
          const { data } = await studentQuizService.myResults();
          set({ myResults: data });
        } finally {
          set({ myResultsLoading: false });
        }
      },

      // ── generateAIQuiz (admin) ──────────────────────────────────────────────
      generateAIQuiz: async (formData) => {
        set({ isGenerating: true, generateError: null });
        try {
          const { data } = await studentQuizService.generateAI(formData);
          set((s) => ({ quizzes: [data.quiz, ...s.quizzes] }));
          return data.quiz;
        } catch (err: any) {
          const msg = err.response?.data?.detail || "AI generation failed.";
          set({ generateError: msg });
          throw err;
        } finally {
          set({ isGenerating: false });
        }
      },

      // ── NEW: fetchMyMaterials ───────────────────────────────────────────────
      fetchMyMaterials: async () => {
        set({ myMaterialsLoading: true });
        try {
          const { data } = await studentQuizService.myMaterials();
          // Handle both paginated { results: [] } and plain array responses
          const list = Array.isArray(data)
            ? data
            : ((data as any).results ?? []);
          set({ myMaterials: list });
        } catch (err) {
          console.error("[fetchMyMaterials] failed:", err);
          set({ myMaterials: [] });
        } finally {
          set({ myMaterialsLoading: false });
        }
      },

      // ── NEW: studentGenerateQuiz ────────────────────────────────────────────
      studentGenerateQuiz: async (payload) => {
        set({ isGenerating: true, generateError: null });
        try {
          const { data } = await studentQuizService.studentGenerate(payload);
          set({
            activeSession: data.attempt,
            secondsRemaining: data.attempt.seconds_remaining,
          });
          return data;
        } catch (err: any) {
          const msg = err.response?.data?.detail || "AI generation failed.";
          set({ generateError: msg });
          throw err;
        } finally {
          set({ isGenerating: false });
        }
      },

      // ── NEW: fetchStudentHistory ────────────────────────────────────────────
      fetchStudentHistory: async () => {
        set({ studentHistoryLoading: true });
        try {
          const { data } = await studentQuizService.studentHistory();
          set({ studentHistory: data });
        } catch {
          // silently fail
        } finally {
          set({ studentHistoryLoading: false });
        }
      },

      resetErrors: () =>
        set({ quizzesError: null, sessionError: null, generateError: null }),
    }),
    { name: "QuizStore" },
  ),
);
