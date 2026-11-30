import { useCallback, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { sectionDetails } from '@/components/dashboard/dashboard-types';
import type { Tone } from '@/components/dashboard/dashboard-tokens';
import { DeviceDesktop } from '@/pages/dashboard/components/shared/DeviceDesktop';
import { DeviceHeader } from '@/pages/dashboard/components/shared/DeviceHeader';
import { useDeviceMessages } from '@/pages/dashboard/hooks/useDeviceMessages';
import { useDevicePresence, useSocketConnected } from '@/pages/dashboard/hooks/useDevicePresence';
import { useRemoteSession } from '@/pages/dashboard/hooks/useRemoteSession';
import { useStaleDevice } from '@/pages/dashboard/hooks/useStaleDevice';
import { useDeviceStore } from '@/store/devices';
import { useDeviceSettings, useFamilyStore } from '@/store/family';
import type { DeviceSettingsPatch } from '@/store/family';

/** Orquestador: presencia, sesión remota, comandos y composición del escritorio. */
export default function Device() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const devices = useDeviceStore((state) => state.devices);
  const selectDevice = useDeviceStore((state) => state.selectDevice);
  const device = devices.find((item) => item.id === id);
  const settings = useDeviceSettings(id);
  const updateSettingsState = useFamilyStore((state) => state.updateSettings);
  const { onlineWs, refresh: refreshPresence } = useDevicePresence(id);
  const connected = useSocketConnected();
  const deviceLabel = device?.name || device?.model || 'Dispositivo';
  const online = !!device?.online || onlineWs === true;
  const canSend = online && connected;
  const blocked = useStaleDevice(device, onlineWs, connected);
  const { runCommand } = useDeviceMessages(id, canSend, deviceLabel);
  const { sessions, sessionId, busy, start, end } = useRemoteSession(id, deviceLabel, { enabled: !blocked });

  useEffect(() => {
    if (id && devices.some((item) => item.id === id)) selectDevice(id);
  }, [id, devices, selectDevice]);

  const goBack = useCallback(() => navigate(sectionDetails.devices.path), [navigate]);
  const updateSettings = (patch: DeviceSettingsPatch, action?: { title: string; detail: string; tone?: Tone }) => {
    if (!id) return;
    updateSettingsState(id, patch, action);
  };

  if (!device || !id) {
    return <p className="text-sm text-muted-foreground">Cargando dispositivo...</p>;
  }

  return (
    <DeviceDesktop
      header={
        <DeviceHeader
          device={device}
          onlineWs={onlineWs}
          connected={connected}
          blocked={blocked}
          sessionId={sessionId}
          busy={busy}
          onStart={() => void start()}
          onEnd={() => void end()}
        />
      }
      onBack={goBack}
      title={deviceLabel}
      subtitle={`${device.brand || ''} ${device.model || ''} · Android ${device.android_version || '-'}`}
      device={device}
      settings={settings}
      updateSettings={updateSettings}
      sessions={sessions}
      onCommand={runCommand}
      canSend={canSend}
      blocked={blocked}
      onRefreshPresence={refreshPresence}
      deviceId={id}
    />
  );
}
