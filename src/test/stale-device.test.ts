import { describe, expect, it } from 'vitest';
import { isStaleOffline, STALE_OFFLINE_MS } from '@/pages/dashboard/hooks/useStaleDevice';

const now = new Date('2026-01-01T12:00:00.000Z').getTime();
const ago = (ms: number) => new Date(now - ms).toISOString();

const base = { online: false, onlineWs: false, now };

describe('isStaleOffline', () => {
  it('bloquea cuando no hay last_seen_at o no es válida', () => {
    expect(isStaleOffline({ ...base, lastSeenAt: null })).toBe(true);
    expect(isStaleOffline({ ...base, lastSeenAt: 'no-es-fecha' })).toBe(true);
  });

  it('no bloquea con last_seen_at en el futuro', () => {
    expect(isStaleOffline({ ...base, lastSeenAt: ago(-60_000) })).toBe(false);
  });

  it('bloquea a partir de 2 minutos (umbral inclusivo)', () => {
    expect(isStaleOffline({ ...base, lastSeenAt: ago(STALE_OFFLINE_MS - 1000) })).toBe(false);
    expect(isStaleOffline({ ...base, lastSeenAt: ago(STALE_OFFLINE_MS) })).toBe(true);
    expect(isStaleOffline({ ...base, lastSeenAt: ago(STALE_OFFLINE_MS + 1000) })).toBe(true);
    expect(isStaleOffline({ ...base, lastSeenAt: ago(10 * 60 * 1000) })).toBe(true);
  });

  it('last_seen_at antiguo manda aunque el store tenga online cacheado', () => {
    expect(isStaleOffline({ ...base, online: true, lastSeenAt: ago(10 * 60 * 1000) })).toBe(true);
    expect(isStaleOffline({ ...base, onlineWs: true, lastSeenAt: ago(10 * 60 * 1000) })).toBe(true);
  });

  it('no bloquea mientras la señal del servidor sea reciente', () => {
    expect(isStaleOffline({ ...base, lastSeenAt: ago(30_000) })).toBe(false);
    expect(isStaleOffline({ ...base, online: true, onlineWs: true, lastSeenAt: ago(30_000) })).toBe(false);
  });
});
