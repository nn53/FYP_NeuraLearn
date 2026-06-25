import api from '../lib/axios';

export interface AdminProfile {
  id:         number;
  user:       number;
  department: string | null;
  created_at: string;
  updated_at: string;
  created_by: { id: number; username: string; email: string } | null;
  updated_by: { id: number; username: string; email: string } | null;
}

export interface AdminPayload {
  user:       number;
  department?: string;
}

// GET all admins
export const getAdmins = async (): Promise<AdminProfile[]> => {
  const { data } = await api.get('/admins/');
  return data;
};

// GET single admin
export const getAdmin = async (id: number): Promise<AdminProfile> => {
  const { data } = await api.get(`/admins/${id}/`);
  return data;
};

// GET my admin profile by user id
export const getMyAdminProfile = async (userId: number): Promise<AdminProfile> => {
  const { data } = await api.get('/admins/');
  const mine = data.find((a: AdminProfile) => a.user === userId);
  if (!mine) throw new Error('Admin profile not found');
  return mine;
};

// CREATE admin profile
export const createAdmin = async (payload: AdminPayload): Promise<AdminProfile> => {
  const { data } = await api.post('/admins/create/', payload);
  return data;
};

// UPDATE admin profile
export const updateAdmin = async (
  id: number,
  payload: Partial<AdminPayload>
): Promise<AdminProfile> => {
  const { data } = await api.patch(`/admins/${id}/`, payload);
  return data;
};

// DELETE admin profile
export const deleteAdmin = async (id: number): Promise<void> => {
  await api.delete(`/admins/${id}/`);
};