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

/** Contrato de la sesión persistida (ver implementación en `src/store/auth.ts`). */
export interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  expiresAt: number | null;
  login: (user: User, token: string, refreshToken: string, expiresIn?: number) => void;
  setTokens: (token: string, expiresIn?: number) => void;
  logout: () => void;
  isAuthed: () => boolean;
}
