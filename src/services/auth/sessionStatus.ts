import { SESSION_DEGRADED_NOTIFY_MIN_MS } from '@/config/constants';
import { notify } from '@/lib/notifications';

/** Estado de disponibilidad del servidor, en memoria (no se persiste). */
export type SessionConnectivity = 'online' | 'degraded' | 'restoring';

export interface SessionStatusState {
  connectivity: SessionConnectivity;
  lastVerifiedAt: number | null;
  lastErrorAt: number | null;
}

let state: SessionStatusState = {
  connectivity: 'online',
  lastVerifiedAt: null,
  lastErrorAt: null,
};
const listeners = new Set<() => void>();
let lastDegradedNotifyAt = 0;

function update(next: SessionStatusState): void {
  if (
    next.connectivity === state.connectivity &&
    next.lastVerifiedAt === state.lastVerifiedAt &&
    next.lastErrorAt === state.lastErrorAt
  ) {
    return;
  }
  state = next;
  for (const listener of listeners) listener();
}

export function getSessionStatus(): SessionStatusState {
  return state;
}

export function subscribeSessionStatus(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Marca una renovación en curso sin tapar un estado `degraded` ya notificado. */
export function markSessionRestoring(): void {
  if (state.connectivity === 'online') {
    update({ ...state, connectivity: 'restoring' });
  }
}

/** El servidor respondió: la sesión sigue viva y verificada. */
export function markSessionVerified(): void {
  const now = Date.now();
  if (state.connectivity === 'online' && state.lastVerifiedAt !== null && now - state.lastVerifiedAt < 5_000) {
    return;
  }
  lastDegradedNotifyAt = 0;
  update({ connectivity: 'online', lastVerifiedAt: now, lastErrorAt: null });
}

/**
 * Servidor inalcanzable (sin red, timeout, 502/503/504): avisa sin cerrar la
 * sesión; el aviso está limitado para no repetir toasts en cada petición fallida.
 */
export function markSessionDegraded(): void {
  update({ ...state, connectivity: 'degraded', lastErrorAt: Date.now() });
  const now = Date.now();
  if (now - lastDegradedNotifyAt >= SESSION_DEGRADED_NOTIFY_MIN_MS) {
    lastDegradedNotifyAt = now;
    notify.warning(
      'Servidor no disponible',
      'Mantenemos tu sesión activa y reintentaremos la conexión automáticamente.'
    );
  }
}

/** Restablece el estado tras un logout o un nuevo login. */
export function resetSessionStatus(): void {
  lastDegradedNotifyAt = 0;
  update({ connectivity: 'online', lastVerifiedAt: null, lastErrorAt: null });
}
