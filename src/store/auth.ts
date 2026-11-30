import { create } from 'zustand';
import { persist } from 'zustand/middleware';

interface User {
  id: string;
  email: string;
  parent_id: string;
  display_name: string | null;
  created_at: string;
  // Opcionales para no invalidar sesiones guardadas antes del panel de administración.
  role?: 'usuario' | 'admin';
  is_pro?: boolean;
  is_active?: boolean;
}

interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  login: (user: User, token: string, refreshToken: string) => void;
  setTokens: (token: string) => void;
  setSession: (user: User, token: string, refreshToken: string) => void;
  setUser: (user: User) => void;
  logout: () => void;
  isAuthed: () => boolean;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      refreshToken: null,
      login: (user, token, refreshToken) => set({ user, token, refreshToken }),
      setTokens: (token) => set({ token }),
      setSession: (user, token, refreshToken) => set({ user, token, refreshToken }),
      setUser: (user) => set({ user }),
      logout: () => set({ user: null, token: null, refreshToken: null }),
      isAuthed: () => !!get().token,
    }),
    { name: 'trustlink-auth-v1' }
  )
);
