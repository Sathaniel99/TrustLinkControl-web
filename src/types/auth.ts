import type { AdminRole } from '@/types/admin';

export interface User {
  id: string;
  email: string;
  parent_id: string;
  display_name: string | null;
  created_at: string;
  /** Opcionales para no invalidar sesiones guardadas antes del panel de administración. */
  role?: AdminRole;
  is_pro?: boolean;
  is_active?: boolean;
}

export interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  login: (user: User, token: string, refreshToken: string) => void;
  setTokens: (token: string) => void;
  logout: () => void;
  isAuthed: () => boolean;
}
