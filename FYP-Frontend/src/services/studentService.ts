import api from '../lib/axios';

export interface Student {
  id:          number;
  user:        { id: number; username: string; email: string; role: string };
  department:  string;
  semester:    number;
  roll_number: string;
  created_by:  { id: number; username: string } | null;
  updated_by:  { id: number; username: string } | null;
  created_at:  string;
  updated_at:  string;
}

export interface StudentPayload {
  user:        number;
  department:  string;
  semester:    number;
  roll_number: string;
}

// GET all students
export const getStudents = async (): Promise<Student[]> => {
  const { data } = await api.get('/students/');
  return data;
};

// GET single student by id
export const getStudent = async (id: number): Promise<Student> => {
  const { data } = await api.get(`/students/${id}/`);
  return data;
};

// GET my profile — uses token identity (no userId required)
export const getMyStudentProfile = async (): Promise<Student> => {
  const { data } = await api.get('/students/me/');
  return data;
};

// CREATE student profile
export const createStudent = async (payload: StudentPayload): Promise<Student> => {
  const { data } = await api.post('/students/create/', payload);
  return data;
};

// UPDATE my profile via /me/ (prevents updating other profiles)
export const updateStudent = async (
  payload: Partial<StudentPayload>
): Promise<Student> => {
  const { data } = await api.patch('/students/me/', payload);
  return data;
};

// DELETE student
export const deleteStudent = async (id: number): Promise<void> => {
  await api.delete(`/students/${id}/`);
};