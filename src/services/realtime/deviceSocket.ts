import { env } from '@/config/env';
import { RECONNECT_DELAY_MS, RECONNECT_MAX_DELAY_MS } from '@/config/constants';
import { WS_ENDPOINTS } from '@/lib/endpoints';
import { useAuthStore } from '@/store/auth';
import type { SignalMessage } from '@/types/websocket';

type Handler = (msg: SignalMessage) => void;
type Waiter = {
  resolve: (msg: SignalMessage) => void;
  reject: (error: Error) => void;
  timer: ReturnType<typeof setTimeout>;
  onAbort?: () => void;
};

const RESPONSE_TYPES = new Set(['response', 'file-chunk', 'webrtc', 'webrtc-answer', 'webrtc-ice', 'error']);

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
  reconnectAttempts = 0;
  subscribed = new Map<string, string | undefined>();
  // Varios hooks pueden suscribirse al mismo dispositivo; solo nos damos de
  // baja en el servidor cuando el último deja de necesitarlo.
  private subscribeRefs = new Map<string, number>();
  connectionHandlers = new Set<(connected: boolean) => void>();
  authRequiredHandlers = new Set<() => void>();

  /** Registra la renovación de token cuando el servidor rechaza el access (4001/4003). */
  onAuthRequired(handler: () => void): () => void {
    this.authRequiredHandlers.add(handler);
    return () => {
      this.authRequiredHandlers.delete(handler);
    };
  }

  private emitAuthRequired(): void {
    for (const handler of this.authRequiredHandlers) handler();
  }

  private failWaiters(reason: string): void {
    for (const [requestId, waiter] of this.waiters) {
      clearTimeout(waiter.timer);
      waiter.reject(new Error(reason));
      this.waiters.delete(requestId);
    }
  }

  connect() {
    const token = useAuthStore.getState().token;
    if (!token) return;
    const url = `${env.wsBase}${WS_ENDPOINTS.signal}?token=${encodeURIComponent(token)}`;
    if (
      this.url === url &&
      this.ws &&
      (this.ws.readyState === WebSocket.OPEN || this.ws.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }
    clearTimeout(this.reconnectTimer ?? undefined);
    this.reconnectTimer = null;

    // Al cambiar el token (refresh), sustituye el socket anterior sin disparar
    // su reconexión ni borrar las suscripciones activas.
    const previous = this.ws;
    if (previous) {
      previous.onclose = null;
      previous.onerror = null;
      if (previous.readyState === WebSocket.OPEN || previous.readyState === WebSocket.CONNECTING) {
        previous.close();
        this.failWaiters('Token renovado');
      }
    }
    this.url = url;
    const ws = new WebSocket(url);
    this.ws = ws;

    ws.onopen = () => {
      this.reconnectAttempts = 0;
      for (const [deviceId, accessSessionId] of this.subscribed) {
        this.send(this.subscribePayload(deviceId, accessSessionId));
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
    ws.onclose = (ev) => {
      if (this.ws === ws) this.ws = null;
      this.emitConnection(false);
      this.failWaiters('WebSocket desconectado');
      if (ev.code === 4001 || ev.code === 4003) this.emitAuthRequired();
      if (this.reconnect) {
        const delay = Math.min(
          RECONNECT_DELAY_MS * 2 ** this.reconnectAttempts,
          RECONNECT_MAX_DELAY_MS
        );
        this.reconnectAttempts += 1;
        clearTimeout(this.reconnectTimer ?? undefined);
        this.reconnectTimer = setTimeout(() => this.connect(), delay);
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

  private subscribePayload(deviceId: string, accessSessionId?: string) {
    const payload: Record<string, string> = { type: 'subscribe', device_id: deviceId };
    if (accessSessionId) payload.access_session_id = accessSessionId;
    return payload;
  }

  subscribe(deviceId: string, accessSessionId?: string) {
    const refs = (this.subscribeRefs.get(deviceId) ?? 0) + 1;
    this.subscribeRefs.set(deviceId, refs);
    const changed = this.subscribed.get(deviceId) !== accessSessionId;
    this.subscribed.set(deviceId, accessSessionId);
    // Con varios suscriptores solo reenviamos el subscribe si cambia el contexto
    // de acceso (por ejemplo, al entrar o salir de una sesión de administrador).
    if (refs === 1 || changed) this.send(this.subscribePayload(deviceId, accessSessionId));
  }

  unsubscribe(deviceId: string) {
    const refs = (this.subscribeRefs.get(deviceId) ?? 0) - 1;
    if (refs > 0) {
      this.subscribeRefs.set(deviceId, refs);
      return;
    }
    this.subscribeRefs.delete(deviceId);
    this.subscribed.delete(deviceId);
    this.send({ type: 'unsubscribe', device_id: deviceId });
  }

  /**
   * Envía un comando a la APK y espera su respuesta correlacionada.
   * La APK responde con `response` (datos), `file-chunk` (archivos Base64)
   * o `webrtc` (answer/candidatos).
   */
  request<T = Record<string, unknown>>(
    deviceId: string,
    command: string,
    params: Record<string, unknown> = {},
    timeoutMs = 30_000,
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
      const payload = (msg.payload || {}) as Record<string, unknown>;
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
    this.reconnectTimer = null;
    this.reconnectAttempts = 0;
    this.url = '';
    this.resetSubscriptions();
    this.ws?.close();
  }

  /** Limpia suscripciones solo en logout/cierre real de sesión. */
  private resetSubscriptions(): void {
    this.subscribed.clear();
    this.subscribeRefs.clear();
  }

  /** Habilita de nuevo la reconexión tras un login o una renovación de token. */
  reopen() {
    this.reconnect = true;
  }
}

export const deviceSocket = new DeviceSocket();
