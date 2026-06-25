import { create } from "zustand";
import {
  getStudents,
  getMyStudentProfile,
  updateStudent,
  deleteStudent,
} from "../services/studentService";
import type { Student, StudentPayload } from "../services/studentService";

interface StudentState {
  students: Student[];
  myProfile: Student | null;
  loading: boolean;
  error: string | null;

  fetchStudents: () => Promise<void>;
  fetchMyProfile: (userId?: number) => Promise<void>;
  updateMyProfile: (data: Partial<StudentPayload>) => Promise<void>;
  removeStudent: (id: number) => Promise<void>;
  clearProfile: () => void;
}

export const useStudentStore = create<StudentState>((set, get) => ({
  students: [],
  myProfile: null,
  loading: false,
  error: null,

  fetchStudents: async () => {
    set({ loading: true, error: null });
    try {
      const students = await getStudents();
      set({ students, loading: false });
    } catch {
      set({ error: "Failed to load students", loading: false });
    }
  },

  fetchMyProfile: async (_userId?) => {
    set({ loading: true, error: null });
    try {
      const profile = await getMyStudentProfile();
      set({ myProfile: profile, loading: false });
    } catch {
      set({ myProfile: null, loading: false });
    }
  },

  updateMyProfile: async (data) => {
    try {
      const updated = await updateStudent(data);
      set({ myProfile: updated });
    } catch (err) {
      throw err; // surfaces in Profile.tsx catch block
    }
  },

  removeStudent: async (id) => {
    await deleteStudent(id);
    set((state) => ({
      students: state.students.filter((s) => s.id !== id),
    }));
  },

  clearProfile: () => set({ myProfile: null }),
}));
