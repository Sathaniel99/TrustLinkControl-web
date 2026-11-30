import { BatteryCharging, BatteryMedium, Clock3, Navigation, Wifi, WifiOff } from 'lucide-react';
import type { IceIndicatorState } from '@/hooks/useRemoteStream';
import { formatRelativeTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import type { Device as DeviceData } from '@/store/devices';

/** Indicadores unificados del escritorio: conexión, batería, ICE y sincronía. */
export function DesktopStatusIndicators({
  canSend, device, iceState,
}: {
  canSend: boolean;
  device: DeviceData;
  iceState: IceIndicatorState;
}) {
  const iceLabels: Record<IceIndicatorState, string> = {
    idle: 'ICE inactivo',
    checking: 'ICE negociando',
    connecting: 'ICE conectando',
    connected: 'ICE conectado',
    completed: 'ICE estable',
    disconnected: 'ICE desconectado',
    failed: 'ICE fallido',
    closed: 'ICE cerrado',
  };
  const iceReady = iceState === 'connected' || iceState === 'completed';
  const icePending = iceState === 'checking' || iceState === 'connecting';
  const batteryIcon = device.charging ? BatteryCharging : BatteryMedium;
  const BatteryIcon = batteryIcon;

  return (
    <div className="ml-auto flex shrink-0 flex-wrap items-center justify-end gap-2 text-xs text-muted-foreground">
      <span
        title={canSend ? 'Señal WebSocket lista para enviar comandos' : 'Sin canal WebSocket'}
        className={cn('inline-flex items-center gap-1 rounded-md border px-1.5 py-1', canSend ? 'border-[color:var(--primary)]/40 text-foreground' : 'border-border')}
      >
        {canSend ? <Wifi size={12} className="text-[color:var(--primary)]" /> : <WifiOff size={12} />} WS
      </span>
      {device.battery_level !== null && (
        <span title={device.charging ? 'Batería cargando' : 'Nivel de batería'} className="inline-flex items-center gap-1">
          <BatteryIcon size={12} className={device.charging ? 'text-[color:var(--chart-4)]' : ''} /> {device.battery_level}%{device.charging ? '+' : ''}
        </span>
      )}
      <span
        title="Estado ICE de WebRTC (TURN local 127.0.0.1:3478)"
        className={cn('inline-flex items-center gap-1', iceReady && 'text-[color:var(--primary)]', icePending && 'text-[color:var(--chart-4)]', (iceState === 'failed' || iceState === 'disconnected') && 'text-destructive')}
      >
        <Navigation size={12} className={icePending ? 'animate-pulse' : ''} /> {iceLabels[iceState]}
      </span>
      <span title={device.last_seen_at ? `Última sincronización: ${device.last_seen_at}` : 'Sin sincronización registrada'} className="inline-flex items-center gap-1">
        <Clock3 size={12} /> {device.last_seen_at ? formatRelativeTime(device.last_seen_at) : '-'}
      </span>
    </div>
  );
}
