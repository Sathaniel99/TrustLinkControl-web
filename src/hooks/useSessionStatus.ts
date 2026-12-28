import { useSyncExternalStore } from 'react';
import {
  getSessionStatus,
  subscribeSessionStatus,
  type SessionStatusState,
} from '@/services/auth/sessionStatus';

/** Suscripción al estado de conectividad de la sesión (sin persistencia). */
export function useSessionStatus(): SessionStatusState {
  return useSyncExternalStore(subscribeSessionStatus, getSessionStatus, getSessionStatus);
}
