import { useCallback, useEffect, useRef, useState } from 'react';
import { API_ENDPOINTS } from '@/lib/endpoints';
import api from '@/services/http/client';
import { deviceSocket } from '@/services/realtime/deviceSocket';
import { useDeviceStore } from '@/store/devices';

export function useSocketConnected() {
  const [connected, setConnected] = useState(deviceSocket.isConnected());
  useEffect(() => {
    setConnected(deviceSocket.isConnected());
    return deviceSocket.onConnection(setConnected);
  }, []);
  return connected;
}
export function useDevicePresence(id?: string, accessSessionId?: string | null) {
  const upsert = useDeviceStore((state) => state.upsert);
  const [onlineWs, setOnlineWs] = useState<boolean | null>(null);
  const connected = useSocketConnected();
  const activeRef = useRef(true);

  const refresh = useCallback(async () => {
    if (!id) return;
    try {
      const response = await api.get(API_ENDPOINTS.devices.detail(id, accessSessionId ?? undefined));
      if (!activeRef.current) return;
      upsert(response.data.device);
      setOnlineWs(response.data.online_ws);
    } catch {
      /* se muestra el dispositivo guardado */
    }
  }, [id, upsert, accessSessionId]);

  useEffect(() => {
    if (!id) return;
    activeRef.current = true;
    void refresh();
    deviceSocket.subscribe(id, accessSessionId ?? undefined);
    // Si el dispositivo se corta sin avisar por WS, el detalle periódico es
    // la única forma de refrescar last_seen_at y online_ws.
    const timer = window.setInterval(() => {
      if (activeRef.current) void refresh();
    }, 10_000);
    const off = deviceSocket.on((message) => {
      if (message.type === 'presence' && message.device_id === id) void refresh();
    });
    return () => {
      activeRef.current = false;
      window.clearInterval(timer);
      deviceSocket.unsubscribe(id);
      off();
    };
  }, [id, refresh, connected, accessSessionId]);

  return { onlineWs, refresh };
}
