import { useCallback, useEffect, useState } from 'react';
import { toast } from '@/components/ui/toast';
import { useDeviceCommand } from '@/hooks/useDeviceCommand';
import { deviceSocket } from '@/services/realtime/deviceSocket';
import { monitoredTypes } from '@/pages/dashboard/lib/device-tabs';
import { makeId } from '@/pages/dashboard/lib/device-utils';
import type { CommandResult, ConsoleMessage, RemoteCommand } from '@/pages/dashboard/types';
import { useFamilyStore } from '@/store/family';

export function useDeviceMessages(deviceId?: string, canSend = false, deviceLabel = 'Dispositivo') {
  const [messages, setMessages] = useState<ConsoleMessage[]>([]);
  const addActivity = useFamilyStore((state) => state.addActivity);
  // Todas las órdenes del escritorio pasan por el mismo envoltorio: timeout,
  // cancelación, estado y errores uniformes.
  const { run } = useDeviceCommand(deviceId, canSend);

  const append = useCallback((message: ConsoleMessage) => {
    setMessages((current) => [...current.slice(-99), message]);
  }, []);

  useEffect(() => {
    if (!deviceId) return;
    const off = deviceSocket.on((message) => {
      if (message.device_id && message.device_id !== deviceId) return;
      if (!monitoredTypes.has(message.type)) return;
      const payload = message.payload ?? {};
      const detail = payload.error || payload.message || JSON.stringify(payload);
      append({
        id: makeId(),
        direction: 'in',
        type: message.type === 'event' && message.event ? `event:${message.event}` : message.type,
        detail: String(detail).slice(0, 4000),
        at: new Date().toISOString(),
      });
    });
    return () => { off(); };
  }, [deviceId, append]);

  const runCommand = useCallback<RemoteCommand>(async (command, params = {}, label = command) => {
    if (!deviceId || !canSend) {
      const detail = `${label}: el dispositivo no está disponible`;
      append({ id: makeId(), direction: 'in', type: 'sin-conexión', detail, at: new Date().toISOString() });
      toast.add({ title: 'Dispositivo no disponible', description: detail, type: 'error', timeout: 4200 });
      return null;
    }
    append({
      id: makeId(), direction: 'out', type: command,
      detail: JSON.stringify(params), at: new Date().toISOString(),
    });
    try {
      const result = await run<CommandResult>(command, params, { timeoutMs: 40000 });
      addActivity(deviceId, { title: `Comando: ${label}`, detail: deviceLabel, tone: 'blue' });
      return result;
    } catch (error) {
      const detail = error instanceof Error ? error.message : String(error);
      append({ id: makeId(), direction: 'in', type: 'error', detail, at: new Date().toISOString() });
      addActivity(deviceId, { title: `Error en ${label}`, detail, tone: 'amber' });
      toast.add({ title: `Error en ${label}`, description: detail, type: 'error', timeout: 4200 });
      return null;
    }
  }, [deviceId, canSend, append, addActivity, deviceLabel, run]);

  const clear = useCallback(() => setMessages([]), []);
  return { messages, runCommand, clear };
}
