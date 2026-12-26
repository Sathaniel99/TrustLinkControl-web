import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import { SESSION_REFRESH_SKEW_MS } from '@/config/constants';
import type { User } from '@/types/auth';

interface AuthState {
  user: User | null;
  token: string | null;
  refreshToken: string | null;
  /** Instante (ms epoch) en que caduca el access token, si el servidor lo informó. */
  expiresAt: number | null;
  /** Indica si hay una actualización de perfil en curso (no se persiste). */
  userSyncing: boolean;
  login: (user: User, token: string, refreshToken: string, expiresIn?: number) => void;
  setTokens: (token: string, expiresIn?: number) => void;
  setSession: (user: User, token: string, refreshToken: string, expiresIn?: number) => void;
  setUser: (user: User) => void;
  setUserSyncing: (syncing: boolean) => void;
  logout: () => void;
  isAuthed: () => boolean;
  isTokenExpiringSoon: (skewMs?: number) => boolean;
}

/** Calcula `expiresAt` a partir de `expires_in` o, en su defecto, del claim `exp` del JWT. */
export function computeExpiresAt(expiresIn?: number, token?: string | null): number | null {
  if (typeof expiresIn === 'number' && Number.isFinite(expiresIn) && expiresIn > 0) {
    return Date.now() + expiresIn * 1000;
  }
  if (!token) return null;
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    const normalized = payload.replace(/-/g, '+').replace(/_/g, '/');
    const decoded = JSON.parse(atob(normalized)) as { exp?: unknown };
    if (typeof decoded.exp === 'number' && Number.isFinite(decoded.exp)) {
      return decoded.exp * 1000;
    }
  } catch {
    /* Token opaco o JWT malformado: se mantiene compatibilidad con expiresAt=null. */
  }
  return null;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      refreshToken: null,
      expiresAt: null,
      userSyncing: false,
      login: (user, token, refreshToken, expiresIn) =>
        set({ user, token, refreshToken, expiresAt: computeExpiresAt(expiresIn, token) }),
      setTokens: (token, expiresIn) => set({ token, expiresAt: computeExpiresAt(expiresIn, token) }),
      setSession: (user, token, refreshToken, expiresIn) =>
        set({ user, token, refreshToken, expiresAt: computeExpiresAt(expiresIn, token) }),
      setUser: (user) => set({ user }),
      setUserSyncing: (userSyncing) => set({ userSyncing }),
      logout: () =>
        set({ user: null, token: null, refreshToken: null, expiresAt: null, userSyncing: false }),
      isAuthed: () => {
        const { token, expiresAt } = get();
        return !!token && (expiresAt === null || expiresAt > Date.now());
      },
      isTokenExpiringSoon: (skewMs = SESSION_REFRESH_SKEW_MS) => {
        const { token, expiresAt } = get();
        if (!token) return false;
        return expiresAt !== null && expiresAt - Date.now() <= skewMs;
      },
    }),
    {
      name: 'trustlink-auth-v1',
      // Solo datos de sesión: `userSyncing` es un estado transitorio de UI.
      partialize: (state) => ({
        user: state.user,
        token: state.token,
        refreshToken: state.refreshToken,
        expiresAt: state.expiresAt,
      }),
      merge: (persisted, current) => {
        const saved = (persisted || {}) as Partial<AuthState>;
        // Sesiones guardadas antes de `expiresAt` se aceptan; el primer refresh
        // o la llamada a /api/auth/me las valida contra el servidor.
        const expiresAt =
          typeof saved.expiresAt === 'number' && Number.isFinite(saved.expiresAt)
            ? saved.expiresAt
            : computeExpiresAt(undefined, saved.token);
        return { ...current, ...saved, expiresAt, userSyncing: false };
      },
    }
  )
);
