import { create } from 'zustand';
import { authAPI } from '@/lib/api';
import { User, LoginCredentials, RegisterCredentials } from '@/types/user';
import { connectSocket, disconnectSocket } from '@/lib/socket';

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  login: (credentials: LoginCredentials) => Promise<void>;
  register: (credentials: RegisterCredentials) => Promise<void>;
  logout: () => Promise<void>;
  checkAuth: () => Promise<void>;
  clearError: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,

  login: async (credentials) => {
    try {
      set({ isLoading: true, error: null });
      const response: any = await authAPI.login(credentials);
      const user = response.data.user;
      set({ user, isAuthenticated: true, isLoading: false });
      connectSocket();
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
      throw err;
    }
  },

  register: async (credentials) => {
    try {
      set({ isLoading: true, error: null });
      const response: any = await authAPI.register(credentials);
      const user = response.data.user;
      set({ user, isAuthenticated: true, isLoading: false });
      connectSocket();
    } catch (err: any) {
      set({ error: err.message, isLoading: false });
      throw err;
    }
  },

  logout: async () => {
    try {
      await authAPI.logout();
    } catch {
      // Ignore logout errors
    } finally {
      disconnectSocket();
      set({ user: null, isAuthenticated: false, isLoading: false, error: null });
    }
  },

  checkAuth: async () => {
    try {
      set({ isLoading: true });
      const response: any = await authAPI.getMe();
      const user = response.data.user;
      set({ user, isAuthenticated: true, isLoading: false });
      connectSocket();
    } catch {
      set({ user: null, isAuthenticated: false, isLoading: false });
    }
  },

  clearError: () => set({ error: null }),
}));