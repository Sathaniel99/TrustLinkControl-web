import { useMemo } from 'react';
import { CallsPanel } from '@/pages/dashboard/components/device/calls/CallsPanel';
import { CameraPanel } from '@/pages/dashboard/components/device/camera/CameraPanel';
import { FileBrowser } from '@/pages/dashboard/components/device/files/FileBrowser';
import { LocationPanel } from '@/pages/dashboard/components/device/location/LocationPanel';
import { MicPanel } from '@/pages/dashboard/components/device/mic/MicPanel';
import { NotificationsPanel } from '@/pages/dashboard/components/device/notifications/NotificationsPanel';
import { OverviewPanel } from '@/pages/dashboard/components/device/overview/OverviewPanel';
import { SmsPanel } from '@/pages/dashboard/components/device/sms/SmsPanel';
import { StreamingPanel } from '@/pages/dashboard/components/device/streaming/StreamingPanel';
import { OfflinePanel } from '@/pages/dashboard/components/shared/OfflinePanel';
import type { RemoteCommand, UpdateSettings } from '@/pages/dashboard/types';
import type { Device as DeviceData } from '@/store/devices';
import type { DeviceSettings, RemoteSession } from '@/store/family';

export function DeviceTabContent({
  tab, device, settings, updateSettings, sessions, onCommand, canSend, deviceId,
  blocked, onBack, onRefresh,
}: {
  tab: string;
  device: DeviceData;
  settings: DeviceSettings;
  updateSettings: UpdateSettings;
  sessions: RemoteSession[];
  onCommand: RemoteCommand;
  canSend: boolean;
  deviceId: string;
  blocked: boolean;
  onBack: () => void;
  onRefresh: () => Promise<void>;
}) {
  const content = useMemo(() => {
    // Punto de corte: con el dispositivo dado por desconectado no se monta
    // ningún panel, por lo que tampoco se ejecutan sus hooks ni peticiones.
    if (blocked) return <OfflinePanel device={device} onBack={onBack} onRefresh={onRefresh} />;
    switch (tab) {
      case 'overview': return <OverviewPanel device={device} settings={settings} updateSettings={updateSettings} sessions={sessions} onCommand={onCommand} canSend={canSend} />;
      case 'files': return <FileBrowser deviceId={deviceId} runCommand={onCommand} online={canSend} />;
      case 'camera': return <CameraPanel deviceId={deviceId} runCommand={onCommand} online={canSend} />;
      case 'streaming': return <StreamingPanel deviceId={deviceId} online={canSend} />;
      case 'mic': return <MicPanel deviceId={deviceId} online={canSend} />;
      case 'sms': return <SmsPanel runCommand={onCommand} online={canSend} />;
      case 'calls': return <CallsPanel runCommand={onCommand} online={canSend} />;
      case 'location': return <LocationPanel deviceId={deviceId} runCommand={onCommand} online={canSend} />;
      case 'notifications': return <NotificationsPanel deviceId={deviceId} />;
      default: return null;
    }
  }, [tab, device, settings, updateSettings, sessions, deviceId, onCommand, canSend, blocked, onBack, onRefresh]);

  return content;
}
