import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { sectionDetails } from '@/components/dashboard/dashboard-types';
import type { Tone } from '@/components/dashboard/dashboard-tokens';
import { getAdminAccessSessionIdFromLocation } from '@/lib/endpoints';
import { ADMIN_ROUTES } from '@/app/route-paths';
import { AdminAccessBanner } from '@/pages/dashboard/components/shared/AdminAccessBanner';
import { DeviceDesktop } from '@/pages/dashboard/components/shared/DeviceDesktop';
import { DeviceHeader } from '@/pages/dashboard/components/shared/DeviceHeader';
import { useDeviceMessages } from '@/pages/dashboard/hooks/useDeviceMessages';
import { useDevicePresence, useSocketConnected } from '@/pages/dashboard/hooks/useDevicePresence';
import { useRemoteSession } from '@/pages/dashboard/hooks/useRemoteSession';
import { useStaleDevice } from '@/pages/dashboard/hooks/useStaleDevice';
import { endAdminDeviceAccess } from '@/services/admin/adminService';
import { deviceSocket } from '@/services/realtime/deviceSocket';
import { useDeviceStore, type Device as DeviceData } from '@/store/devices';
import { useDeviceSettings, useFamilyStore } from '@/store/family';
import type { DeviceSettingsPatch } from '@/store/family';

/** Orquestador: presencia, sesión remota, comandos y composición del escritorio. */
export default function Device() {
  const { id } = useParams<{ id: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const devices = useDeviceStore((state) => state.devices);
  const selectDevice = useDeviceStore((state) => state.selectDevice);
  const setMinor = useDeviceStore((state) => state.setMinor);
  const [minorBusy, setMinorBusy] = useState(false);
  const foundDevice = devices.find((item) => item.id === id);
  // El layout puede reemplazar el store (p. ej. al refrescar presencia). Si el
  // dispositivo desaparece un instante, se mantiene el último conocido para no
  // desmontar el escritorio y reiniciar cámara/explorador.
  const lastDeviceRef = useRef<{ id?: string; device?: DeviceData }>({});
  if (foundDevice) lastDeviceRef.current = { id, device: foundDevice };
  const device = foundDevice ?? (lastDeviceRef.current.id === id ? lastDeviceRef.current.device : undefined);
  const settings = useDeviceSettings(id);
  const updateSettingsState = useFamilyStore((state) => state.updateSettings);
  const accessSessionId = useMemo(() => getAdminAccessSessionIdFromLocation(location.search), [location.search]);
  const accessExpiresAt = useMemo(() => new URLSearchParams(location.search).get('expires'), [location.search]);
  const accessReason = useMemo(() => new URLSearchParams(location.search).get('reason'), [location.search]);
  const [endingAccess, setEndingAccess] = useState(false);
  const [accessExpired, setAccessExpired] = useState(false);
  const { onlineWs, refresh: refreshPresence } = useDevicePresence(id, accessSessionId);
  const connected = useSocketConnected();
  const deviceLabel = device?.name || device?.model || 'Dispositivo';
  const online = !!device?.online || onlineWs === true;
  const canSend = online && connected;
  const blocked = useStaleDevice(device, onlineWs, connected);
  const { runCommand } = useDeviceMessages(id, canSend, deviceLabel);
  const { sessions, sessionId, busy, start, end } = useRemoteSession(id, deviceLabel, {
    enabled: !blocked,
    accessSessionId,
  });

  useEffect(() => {
    if (id && devices.some((item) => item.id === id)) selectDevice(id);
  }, [id, devices, selectDevice]);

  useEffect(() => {
    if (!id || !accessSessionId) return;
    const off = deviceSocket.on((message) => {
      if (message.type !== 'error' || (message.device_id && message.device_id !== id)) return;
      const code = (message.payload as { code?: string } | undefined)?.code;
      if (code === 'access_expired' || code === 'admin_access_required') {
        setAccessExpired(true);
        navigate(ADMIN_ROUTES.adminDevices, { replace: true });
      }
    });
    return () => { off(); };
  }, [id, accessSessionId, navigate]);

  const toggleMinor = useCallback(
    async (isMinor: boolean) => {
      if (!id || minorBusy) return;
      setMinorBusy(true);
      try {
        await setMinor(id, isMinor);
      } finally {
        setMinorBusy(false);
      }
    },
    [id, minorBusy, setMinor]
  );

  const goBack = useCallback(() => navigate(sectionDetails.devices.path), [navigate]);
  const endAccess = useCallback(async () => {
    if (!id || !accessSessionId || endingAccess) return;
    setEndingAccess(true);
    try {
      await endAdminDeviceAccess(id, accessSessionId);
    } catch {
      /* se navega igualmente; el backend puede haber expirado la sesión */
    } finally {
      setEndingAccess(false);
      navigate(ADMIN_ROUTES.adminDevices);
    }
  }, [id, accessSessionId, endingAccess, navigate]);
  const updateSettings = (patch: DeviceSettingsPatch, action?: { title: string; detail: string; tone?: Tone }) => {
    if (!id) return;
    updateSettingsState(id, patch, action);
  };

  if (!device || !id) {
    return <p className="text-sm text-muted-foreground">Cargando dispositivo...</p>;
  }

  return (
    <DeviceDesktop
      banner={accessSessionId ? (
        <AdminAccessBanner
          expiresAt={accessExpiresAt}
          reason={accessReason}
          expired={accessExpired}
          ending={endingAccess}
          onEnd={() => void endAccess()}
        />
      ) : undefined}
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
          canManageMinor={!accessSessionId}
          minorBusy={minorBusy}
          onToggleMinor={(value) => void toggleMinor(value)}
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
