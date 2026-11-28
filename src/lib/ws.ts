import { useAuthStore } from '../store/auth';

export interface SignalMessage {
  type: string;
  device_id?: string;
  request_id?: string;
  id?: string;
  event?: string;
  payload?: Record<string, any>;
}

type Handler = (msg: SignalMessage) => void;
type Waiter = {
  resolve: (msg: SignalMessage) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
  onAbort?: () => void;
};

const RESPONSE_TYPES = new Set(['response', 'file-chunk', 'webrtc', 'webrtc-answer', 'webrtc-ice', 'error']);

/**
 * En producción se usa el mismo host que sirve el panel (wss:// si hay TLS).
 * En desarrollo, Vite redirige /ws al servidor local; VITE_WS_BASE sigue
 * permitiendo un despliegue con API en otro dominio.
 */
function defaultWsBase(): string {
  const explicitWs = import.meta.env.VITE_WS_BASE;
  if (explicitWs) return explicitWs.replace(/\/$/, '');
  const explicitApi = import.meta.env.VITE_API_BASE;
  if (explicitApi) return explicitApi.replace(/^http/, 'ws').replace(/\/$/, '');
  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.host}`;
}

/**
 * Canal WebSocket del panel con el servidor (/ws/signal).
 *
 * El servidor reenvía los mensajes de la APK sin cambiar su `request_id`, así
 * que las respuestas se correlacionan aquí. `id` se mantiene por compatibilidad
 * con el cliente anterior, pero el contrato real usa `request_id`.
 */
export class DeviceSocket {
  ws: WebSocket | null = null;
  url = '';
  handlers = new Set<Handler>();
  private waiters = new Map<string, Waiter>();
  reconnect = true;
  reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  subscribed = new Set<string>();
  connectionHandlers = new Set<(connected: boolean) => void>();

  connect() {
    const token = useAuthStore.getState().token;
    if (!token || this.ws?.readyState === WebSocket.OPEN || this.ws?.readyState === WebSocket.CONNECTING) return;
    const base = defaultWsBase();
    this.url = `${base}/ws/signal?token=${encodeURIComponent(token)}`;
    const ws = new WebSocket(this.url);
    this.ws = ws;

    ws.onopen = () => {
      for (const deviceId of this.subscribed) {
        this.send({ type: 'subscribe', device_id: deviceId });
      }
      this.emitConnection(true);
    };
    ws.onmessage = (ev) => {
      try {
        const msg = JSON.parse(ev.data) as SignalMessage;
        if (msg.type === 'webrtc') console.debug('[ws] signal', JSON.stringify(msg));
        const requestId = msg.request_id || msg.id;
        if (requestId && RESPONSE_TYPES.has(msg.type)) {
          const waiter = this.waiters.get(requestId);
          if (waiter) {
            clearTimeout(waiter.timer);
            this.waiters.delete(requestId);
            waiter.resolve(msg);
          }
        }
        for (const h of this.handlers) h(msg);
      } catch {
        /* noop */
      }
    };
    ws.onclose = () => {
      if (this.ws === ws) this.ws = null;
      this.emitConnection(false);
      for (const [requestId, waiter] of this.waiters) {
        clearTimeout(waiter.timer);
        waiter.reject(new Error('WebSocket desconectado'));
        this.waiters.delete(requestId);
      }
      if (this.reconnect) {
        clearTimeout(this.reconnectTimer ?? undefined);
        this.reconnectTimer = setTimeout(() => this.connect(), 2000);
      }
    };
    ws.onerror = () => ws.close();
  }

  private emitConnection(connected: boolean) {
    for (const handler of this.connectionHandlers) handler(connected);
  }

  isConnected() {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  send(msg: Record<string, unknown>) {
    if (!this.isConnected()) return false;
    this.ws!.send(JSON.stringify(msg));
    return true;
  }

  subscribe(deviceId: string) {
    this.subscribed.add(deviceId);
    this.send({ type: 'subscribe', device_id: deviceId });
  }

  unsubscribe(deviceId: string) {
    this.subscribed.delete(deviceId);
    this.send({ type: 'unsubscribe', device_id: deviceId });
  }

  /**
   * Envía un comando a la APK y espera su respuesta correlacionada.
   * La APK responde con `response` (datos), `file-chunk` (archivos Base64)
   * o `webrtc` (answer/candidatos).
   */
  request<T = Record<string, any>>(
    deviceId: string,
    command: string,
    params: Record<string, unknown> = {},
    timeoutMs = 30000,
    signal?: AbortSignal
  ): Promise<T> {
    if (!this.isConnected()) throw new Error('WebSocket no conectado');
    const requestId = `${command}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const promise = new Promise<SignalMessage>((resolve, reject) => {
      const timer = setTimeout(() => {
        this.waiters.delete(requestId);
        reject(new Error(`Timeout esperando ${command}`));
      }, timeoutMs);
      const waiter: Waiter = { resolve, reject, timer };
      if (signal) {
        if (signal.aborted) {
          clearTimeout(timer);
          reject(new DOMException('Comando cancelado', 'AbortError'));
          return;
        }
        waiter.onAbort = () => {
          clearTimeout(timer);
          this.waiters.delete(requestId);
          reject(new DOMException('Comando cancelado', 'AbortError'));
        };
        signal.addEventListener('abort', waiter.onAbort, { once: true });
      }
      this.waiters.set(requestId, waiter);
    });
    const sent = this.send({
      type: 'command',
      device_id: deviceId,
      request_id: requestId,
      payload: { command, ...params },
    });
    if (!sent) {
      this.cancel(requestId);
      return Promise.reject(new Error('WebSocket no conectado'));
    }
    return promise.then((msg) => {
      const payload = (msg.payload || {}) as Record<string, any>;
      if (msg.type === 'error' || payload.error) {
        throw new Error(String(payload.error || payload.message || 'Error del dispositivo'));
      }
      return payload as T;
    });
  }

  /** Cancela una petición pendiente sin esperar al timeout. */
  cancel(requestId: string): void {
    const waiter = this.waiters.get(requestId);
    if (!waiter) return;
    clearTimeout(waiter.timer);
    if (waiter.onAbort) waiter.onAbort = undefined;
    this.waiters.delete(requestId);
    waiter.reject(new DOMException('Comando cancelado', 'AbortError'));
  }

  on(handler: Handler): () => void {
    this.handlers.add(handler);
    return () => { this.handlers.delete(handler); };
  }

  onConnection(handler: (connected: boolean) => void): () => void {
    this.connectionHandlers.add(handler);
    return () => { this.connectionHandlers.delete(handler); };
  }

  close() {
    this.reconnect = false;
    clearTimeout(this.reconnectTimer ?? undefined);
    this.ws?.close();
  }
}

export const deviceSocket = new DeviceSocket();
