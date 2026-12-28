import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

class FakeWebSocket {
  static OPEN = 1;
  static CONNECTING = 0;
  static CLOSING = 2;
  static CLOSED = 3;
  readyState = FakeWebSocket.CONNECTING;
  url: string;
  sent: string[] = [];
  onopen: ((ev: Event) => void) | null = null;
  onclose: ((ev: CloseEvent) => void) | null = null;
  onerror: (() => void) | null = null;
  onmessage: ((ev: MessageEvent) => void) | null = null;

  constructor(url: string) {
    this.url = url;
    fakeSockets.push(this);
  }

  send(data: string) {
    this.sent.push(data);
  }

  open() {
    this.readyState = FakeWebSocket.OPEN;
    this.onopen?.(new Event('open'));
  }

  close(code = 1000) {
    this.readyState = FakeWebSocket.CLOSED;
    this.onclose?.({ code } as CloseEvent);
  }
}

const fakeSockets: FakeWebSocket[] = [];

import { deviceSocket } from '@/services/realtime/deviceSocket';
import { useAuthStore } from '@/store/auth';

describe('deviceSocket ante renovación de token', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    fakeSockets.length = 0;
    vi.stubGlobal('WebSocket', FakeWebSocket);
    deviceSocket.close();
    deviceSocket.reopen();
    useAuthStore.getState().setTokens('access-1', 600);
  });

  afterEach(() => {
    deviceSocket.close();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('conserva las suscripciones al reconectar con un token renovado', () => {
    deviceSocket.subscribe('dev-1');
    deviceSocket.connect();
    const first = fakeSockets[0];
    expect(first.url).toContain('token=access-1');
    first.open();
    expect(first.sent).toEqual([JSON.stringify({ type: 'subscribe', device_id: 'dev-1' })]);

    useAuthStore.getState().setTokens('access-2', 600);
    deviceSocket.reopen();
    deviceSocket.connect();
    const second = fakeSockets[1];
    expect(second.url).toContain('token=access-2');
    expect(deviceSocket.subscribed.has('dev-1')).toBe(true);
    second.open();
    expect(second.sent).toEqual([JSON.stringify({ type: 'subscribe', device_id: 'dev-1' })]);
  });

  it('solicita renovación de token cuando el servidor cierra con 4001', () => {
    const onAuthRequired = vi.fn();
    const off = deviceSocket.onAuthRequired(onAuthRequired);
    deviceSocket.connect();
    const ws = fakeSockets[0];
    ws.open();
    ws.close(4001);

    expect(onAuthRequired).toHaveBeenCalledTimes(1);
    // El cierre del WS nunca cierra la sesión por sí mismo: sigue reconectando.
    expect(deviceSocket.reconnect).toBe(true);
    off();
  });
});
