import { useEffect, useState } from 'react';
import { base64ToUrl } from '@/services/device/commands';
import { deviceSocket } from '@/services/realtime/deviceSocket';
import type { CameraFacing } from '@/pages/dashboard/types';

/** Fotogramas JPEG de la cámara while la APK no expone un track WebRTC de cámara. */
export function useCameraFrames(deviceId: string | undefined, facing: CameraFacing, enabled: boolean) {
  const [frame, setFrame] = useState<{ url: string; size: number; at: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!enabled || !deviceId) {
      setFrame(null);
      return;
    }
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | null = null;
    let url: string | null = null;
    const controller = new AbortController();
    setError(null);

    const loop = async () => {
      if (cancelled) return;
      try {
        const result = await deviceSocket.request<Record<string, any>>(deviceId, 'camera.photo', { facing }, 20000, controller.signal);
        if (cancelled) return;
        if (result?.data) {
          if (url) URL.revokeObjectURL(url);
          url = base64ToUrl(String(result.data), String(result.mime || 'image/jpeg'));
          setFrame({ url, size: Number(result.size || 0), at: Date.now() });
        } else if (result?.error) {
          setError(String(result.error));
        }
      } catch (err) {
        if (!cancelled && !(err instanceof DOMException && err.name === 'AbortError')) {
          setError(err instanceof Error ? err.message : String(err));
        }
      } finally {
        if (!cancelled) timer = setTimeout(() => void loop(), 500);
      }
    };

    void loop();
    return () => {
      cancelled = true;
      controller.abort();
      if (timer) clearTimeout(timer);
      if (url) URL.revokeObjectURL(url);
      setFrame(null);
      if (deviceSocket.isConnected()) deviceSocket.send({ type: 'command', device_id: deviceId, payload: { command: 'camera.stop' } });
    };
  }, [deviceId, facing, enabled]);

  return { frame, error };
}
