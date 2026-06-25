import { create } from 'zustand';
import {
  getAdmins,
  getMyAdminProfile,
  updateAdmin,
  deleteAdmin,
} from '../services/adminService';
import type { AdminProfile, AdminPayload } from '../services/adminService';

interface AdminState {
  admins:    AdminProfile[];
  myProfile: AdminProfile | null;
  loading:   boolean;
  error:     string | null;

  fetchAdmins:     ()                                         => Promise<void>;
  fetchMyProfile:  (userId: number)                          => Promise<void>;
  updateMyProfile: (id: number, data: Partial<AdminPayload>) => Promise<void>;
  removeAdmin:     (id: number)                              => Promise<void>;
}

export const useAdminStore = create<AdminState>((set) => ({
  admins:    [],
  myProfile: null,
  loading:   false,
  error:     null,

  fetchAdmins: async () => {
    set({ loading: true, error: null });
    try {
      const admins = await getAdmins();
      set({ admins, loading: false });
    } catch {
      set({ error: 'Failed to load admins', loading: false });
    }
  },

  fetchMyProfile: async (userId) => {
    set({ loading: true, error: null });
    try {
      const profile = await getMyAdminProfile(userId);
      set({ myProfile: profile, loading: false });
    } catch {
      set({ myProfile: null, loading: false });
    }
  },

  updateMyProfile: async (id, data) => {
    const updated = await updateAdmin(id, data);
    set({ myProfile: updated });
    set(state => ({
      admins: state.admins.map(a => a.id === id ? updated : a),
    }));
  },

  removeAdmin: async (id) => {
    await deleteAdmin(id);
    set(state => ({
      admins: state.admins.filter(a => a.id !== id),
    }));
  },
}));