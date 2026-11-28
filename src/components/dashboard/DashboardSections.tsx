import { useEffect, useMemo, useRef, useState, type ElementType } from 'react';
import { useNavigate } from 'react-router-dom';
import { Activity, AppWindow, ArrowRight, AudioLines, Bell, Check, Clock3, FileAudio2, FileImage, FileVideo2, Globe2, HardDrive, Image as ImageIcon, Info, MapPin, MessageSquare, MoreVertical, Music2, Pause, Pencil, Play, RefreshCw, Search, ShieldAlert, ShieldCheck, Smartphone, Star, Video } from 'lucide-react';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { deviceCommands, formatBytes } from '@/lib/device-commands';
import { revokeDevice } from '@/lib/deviceApi';
import { formatMinutes, formatRelativeTime } from '@/lib/format';
import { useDeviceEvents } from '@/hooks/useDeviceData';
import { useDeviceFacts, type RealMediaItem } from '@/hooks/useDeviceFacts';
import type { Device as DeviceData } from '@/store/devices';
import { useDeviceStore, useSelectedDevice } from '@/store/devices';
import { useDeviceActivity, useDeviceRequests, useDeviceSettings, useFamilyStore, type AccessRequest } from '@/store/family';
import { DeviceSelector } from './DeviceSelector';
import { sectionDetails } from './dashboard-types';
import { toneStyles } from './dashboard-tokens';
import { useDashboardUI } from './DashboardLayout';
import { EmptyState, IconTile, PageHeader, Panel, PanelActionHeader, PanelBody, PanelDescription, PanelHeader, PanelTitle, PrimaryButton, ProgressBar, SecondaryButton, SectionNote, ToggleRow } from './ui';
import { Separator } from '../ui/separator';

type MediaFilter = 'all' | 'photo' | 'video' | 'audio' | 'favorites';
type MediaItem = RealMediaItem;

function formatMediaDate(value: number) {
  if (!value) return 'Fecha desconocida';
  return new Date(value).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' });
}

/** Miniatura real solicitada a la APK solo cuando entra en pantalla. */
function MediaThumb({ deviceId, item }: { deviceId: string; item: MediaItem }) {
  const holder = useRef<HTMLDivElement | null>(null);
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (item.type === 'audio' || !holder.current) return;
    let active = true;
    let objectUrl: string | null = null;
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      const request = item.path
        ? deviceCommands.internalThumbnail(deviceId, item.path, 320)
        : item.uri
          ? deviceCommands.fileThumbnail(deviceId, item.uri, 320)
          : Promise.reject(new Error('Sin ruta'));
      void request.then((result) => {
        if (!active || !result.data) return;
        objectUrl = `data:${item.type === 'video' ? 'image/jpeg' : 'image/jpeg'};base64,${result.data}`;
        setUrl(objectUrl);
      }).catch(() => undefined);
    }, { rootMargin: '120px' });
    observer.observe(holder.current);
    return () => {
      active = false;
      observer.disconnect();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [deviceId, item.path, item.uri, item.type]);

  return (
    <div ref={holder} className={cn('relative flex h-[124px] items-center justify-center overflow-hidden', item.type === 'photo' && 'bg-muted', item.type === 'video' && 'bg-[linear-gradient(145deg,#214639,#416f65_45%,#b79a61)]', item.type === 'audio' && 'bg-[linear-gradient(145deg,#203458,#465f90_56%,#9583c8)]')}>
      {url && <img src={url} alt="" className="h-full w-full object-cover" />}
      {item.type === 'video' && !url && <span className="grid h-[34px] w-[34px] place-items-center rounded-full border border-white/40 bg-[#10182755] pl-[2px] text-white backdrop-blur-sm"><Play size={15} fill="currentColor" /></span>}
      {item.type === 'audio' && <AudioLines size={30} className="text-white" />}
      {item.type !== 'photo' && <span className="absolute left-[9px] top-[9px] rounded-[5px] border border-white/20 bg-[#10182766] px-[6px] py-1 text-sm font-bold tracking-widest text-white">{item.type === 'video' ? 'VÍDEO' : 'AUDIO'}</span>}
    </div>
  );
}

export function DevicesSection() {
  const navigate = useNavigate();
  const devices = useDeviceStore((state) => state.devices);
  const selectedId = useDeviceStore((state) => state.selectedId);
  const selectDevice = useDeviceStore((state) => state.selectDevice);
  const upsert = useDeviceStore((state) => state.upsert);
  const renameDeviceState = useDeviceStore((state) => state.renameDevice);
  const settingsByDevice = useFamilyStore((state) => state.settingsByDevice);
  const updateSettings = useFamilyStore((state) => state.updateSettings);
  const addActivity = useFamilyStore((state) => state.addActivity);
  const { openPairing } = useDashboardUI();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftName, setDraftName] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [nameError, setNameError] = useState<string | null>(null);
  const details = sectionDetails.devices;
  const ordered = useMemo(
    () => [...devices].sort((left, right) => Number(right.id === selectedId) - Number(left.id === selectedId)),
    [devices, selectedId]
  );

  const saveName = async (device: DeviceData) => {
    const name = draftName.trim();
    if (!name || name.length > 80) {
      setNameError('El nombre debe tener entre 1 y 80 caracteres.');
      return;
    }
    setNameError(null);
    setBusyId(device.id);
    try {
      await renameDeviceState(device.id, name);
      addActivity(device.id, { title: 'Dispositivo renombrado', detail: `Nombre actualizado a ${name}`, tone: 'blue' });
      setEditingId(null);
    } catch {
      setNameError('No se pudo guardar el nombre. Inténtalo de nuevo.');
    } finally {
      setBusyId(null);
    }
  };

  const revoke = async (device: DeviceData) => {
    if (!window.confirm(`¿Revocar el acceso de ${device.name || device.model || 'este dispositivo'}?`)) return;
    setBusyId(device.id);
    try {
      await revokeDevice(device.id);
    } catch {
      /* el estado local queda revocado de todos modos */
    } finally {
      upsert({ ...device, status: 'revoked', online: false });
      addActivity(device.id, { title: 'Dispositivo revocado', detail: 'Se retiró el acceso desde el panel familiar', tone: 'amber' });
      setBusyId(null);
    }
  };

  return (
    <>
      <PageHeader eyebrow={details.eyebrow} title="Teléfonos de la familia" description={details.description} action={<PrimaryButton onClick={openPairing}><Smartphone size={16} /> Vincular dispositivo</PrimaryButton>} />

      <Separator />

      {!ordered.length ? (
        <EmptyState><Smartphone size={20} /><p>No hay dispositivos vinculados. Usa tu Parent ID en la app Android.</p></EmptyState>
      ) : (
        <div className="grid grid-cols-2 gap-2 max-[760px]:grid-cols-1 min-[1280px]:grid-cols-3">
          {ordered.map((device: DeviceData, index) => {
            const selected = device.id === selectedId;
            const revoked = device.status === 'revoked';
            const settings = settingsByDevice[device.id];
            const paused = !!settings?.paused;
            const used = settings?.usageMinutes ?? 0;
            const locationSharing = !!settings?.locationSharing;
            const name = device.name || device.model || 'Dispositivo';
            const detail = name === device.name ? device.model || 'Dispositivo familiar' : name;
            const battery = device.battery_level != null ? `${device.battery_level}%${device.charging ? ' ⚡' : ''}` : '-';
            return (
              <Panel key={device.id} className={cn('min-w-0', selected && 'border-[color:var(--primary)] ring-2 ring-[color-mix(in_srgb,var(--primary)_28%,transparent)]')}>
                <div className="flex items-center gap-2.5 px-3 py-2.5">
                  <span className={cn('grid h-9 w-9 shrink-0 place-items-center rounded-[9px] border border-transparent', index % 2 ? cn(toneStyles.blue, 'border-[color-mix(in_srgb,var(--chart-2)_20%,transparent)]') : cn(toneStyles.mint, 'border-[color-mix(in_srgb,var(--primary)_20%,transparent)]'))}>
                    <Smartphone size={18} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex min-w-0 items-center gap-1.5">
                      <strong className="truncate text-sm font-semibold text-foreground" title={name}>{name}</strong>
                      {selected && <span className="shrink-0 rounded bg-[color-mix(in_srgb,var(--primary)_16%,transparent)] px-1.5 py-0.5 text-[11px] font-semibold text-[color:var(--primary)]">Activo</span>}
                    </div>
                    <p className="flex min-w-0 items-center gap-1 truncate text-xs text-muted-foreground" title={`${device.brand || ''} ${device.model || ''} · Android ${device.android_version || '-'}`}>
                      <i className={cn('h-[6px] w-[6px] shrink-0 rounded-full', device.online ? 'bg-[color:var(--primary)]' : 'bg-muted-foreground')} />
                      {device.online ? 'En línea' : formatRelativeTime(device.last_seen_at)} · {battery} · {formatMinutes(used)} · Android {device.android_version || '-'}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5">
                    <button type="button" aria-label={`Ver detalle de ${name}`} title="Ver detalle" onClick={() => { selectDevice(device.id); navigate(`/dashboard/device/${device.id}`); }} className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground">
                      <ArrowRight size={15} />
                    </button>
                    <button type="button" aria-label={selected ? `${name} seleccionado` : `Seleccionar ${name}`} title={selected ? 'Seleccionado' : 'Seleccionar'} disabled={selected} onClick={() => selectDevice(device.id)} className={cn('grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground disabled:cursor-default', selected && 'text-[color:var(--primary)]')}>
                      <Check size={15} />
                    </button>
                    <DropdownMenu.Root>
                      <DropdownMenu.Trigger asChild>
                        <button type="button" aria-label={`Acciones de ${name}`} title="Más acciones" className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground">
                          <MoreVertical size={15} />
                        </button>
                      </DropdownMenu.Trigger>
                      <DropdownMenu.Portal>
                        <DropdownMenu.Content align="end" sideOffset={5} className="z-50 min-w-[200px] rounded-lg border border-border bg-popover p-1 text-sm text-popover-foreground shadow-xl">
                          <DropdownMenu.Item disabled={revoked || busyId === device.id} onSelect={() => updateSettings(device.id, { paused: !paused }, { title: paused ? 'Acceso reanudado' : 'Acceso pausado', detail, tone: paused ? 'mint' : 'amber' })} className="flex cursor-pointer select-none items-center gap-2 rounded-md px-2 py-1.5 outline-none data-[highlighted]:bg-muted data-[disabled]:opacity-50 data-[disabled]:cursor-not-allowed">
                            {paused ? <Play size={14} /> : <Pause size={14} />} {paused ? 'Reanudar acceso' : 'Pausar acceso'}
                          </DropdownMenu.Item>
                          <DropdownMenu.Item disabled={busyId === device.id} onSelect={() => { setDraftName(device.name || device.model || ''); setNameError(null); setEditingId(device.id); }} className="flex cursor-pointer select-none items-center gap-2 rounded-md px-2 py-1.5 outline-none data-[highlighted]:bg-muted data-[disabled]:opacity-50">
                            <Pencil size={14} /> Renombrar
                          </DropdownMenu.Item>
                          <DropdownMenu.Item disabled={revoked} onSelect={() => updateSettings(device.id, { locationSharing: !locationSharing }, { title: locationSharing ? 'Ubicación desactivada' : 'Ubicación compartida', detail, tone: locationSharing ? 'amber' : 'mint' })} className="flex cursor-pointer select-none items-center gap-2 rounded-md px-2 py-1.5 outline-none data-[highlighted]:bg-muted data-[disabled]:opacity-50">
                            <MapPin size={14} /> {locationSharing ? 'Ocultar ubicación' : 'Compartir ubicación'}
                          </DropdownMenu.Item>
                          {!revoked && (
                            <>
                              <DropdownMenu.Separator className="my-1 h-px bg-border" />
                              <DropdownMenu.Item disabled={busyId === device.id} onSelect={() => void revoke(device)} className="flex cursor-pointer select-none items-center gap-2 rounded-md px-2 py-1.5 text-[color:var(--chart-5)] outline-none data-[highlighted]:bg-muted data-[disabled]:opacity-50">
                                <ShieldAlert size={14} /> Revocar acceso
                              </DropdownMenu.Item>
                            </>
                          )}
                        </DropdownMenu.Content>
                      </DropdownMenu.Portal>
                    </DropdownMenu.Root>
                  </div>
                </div>
                {editingId === device.id && (
                  <div className="flex flex-wrap items-center gap-2 border-t border-border px-3 py-2">
                    <Input
                      aria-label="Nuevo nombre del dispositivo"
                      value={draftName}
                      maxLength={80}
                      onChange={(event) => { setDraftName(event.target.value); setNameError(null); }}
                      onKeyDown={(event) => { if (event.key === 'Enter') void saveName(device); }}
                      className="h-8 min-w-[160px] flex-1 text-sm"
                    />
                    <SecondaryButton className="h-8 text-xs" disabled={busyId === device.id || !draftName.trim()} onClick={() => void saveName(device)}>Guardar</SecondaryButton>
                    <SecondaryButton className="h-8 text-xs" disabled={busyId === device.id} onClick={() => { setEditingId(null); setNameError(null); }}>Cancelar</SecondaryButton>
                    {nameError && <span className="w-full text-sm text-destructive">{nameError}</span>}
                  </div>
                )}
              </Panel>
            );
          })}
        </div>
      )}
    </>
  );
}

export function TimeSection() {
  const device = useSelectedDevice();
  const settings = useDeviceSettings(device?.id);
  const updateSettings = useFamilyStore((state) => state.updateSettings);
  const addActivity = useFamilyStore((state) => state.addActivity);
  const details = sectionDetails.time;
  const facts = useDeviceFacts(device?.id, device?.online);
  const dailyLimit = settings.dailyLimitMinutes;
  const used = facts.usage?.today_minutes ?? settings.usageMinutes;
  const chart = (facts.usage?.daily || []).map((day) => ({
    day: new Date(`${day.date}T12:00:00`).toLocaleDateString('es-ES', { weekday: 'short' }).replace('.', ''),
    minutes: day.minutes,
  }));

  const logLimit = () => {
    if (!device) return;
    addActivity(device.id, { title: 'Límite diario actualizado', detail: `Nuevo límite: ${formatMinutes(dailyLimit)}`, tone: 'blue' });
  };

  return (
    <>
      <PageHeader eyebrow={details.eyebrow} title="Tiempo y rutinas" description={device ? `${details.description} · ${device.name || device.model || 'Dispositivo'}` : details.description} action={<DeviceSelector compact />} />

      <Separator />

      {!device ? (
        <EmptyState><Clock3 size={20} /><p>Selecciona un dispositivo para configurar sus tiempos.</p></EmptyState>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-[14px] max-[820px]:grid-cols-1">
            <Panel>
              <PanelHeader>
                <div className="min-w-0"><PanelTitle>Límite diario de pantalla</PanelTitle><PanelDescription>{device.name || device.model || 'Dispositivo'} · de lunes a viernes</PanelDescription></div>
                <IconTile tone="mint" className="h-[33px] w-[33px] rounded-[9px]"><Clock3 size={18} /></IconTile>
              </PanelHeader>
              <PanelBody>
                <div className="my-2 flex items-baseline gap-[7px]">
                  <strong className="text-3xl font-semibold tracking-tight">{formatMinutes(dailyLimit)}</strong>
                  <span className="text-base text-muted-foreground">por día</span>
                </div>
                <input
                  className="w-full cursor-pointer accent-[color:var(--primary)]"
                  type="range"
                  min={60}
                  max={360}
                  step={15}
                  value={dailyLimit}
                  aria-label="Límite diario"
                  onChange={(event) => updateSettings(device.id, { dailyLimitMinutes: Number(event.target.value) })}
                  onPointerUp={logLimit}
                  onKeyUp={logLimit}
                />
                <div className="mt-[6px] flex justify-between text-sm text-muted-foreground"><span>1 h</span><span>6 h</span></div>
                <div className="mb-2 mt-[21px] flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
                  <span>Hoy · {facts.usage?.available ? 'UsageStatsManager' : 'sin datos reales'}</span>
                  <span className="flex items-center gap-2">
                    <strong className="font-medium text-foreground">{formatMinutes(used)} usados</strong>
                    <SecondaryButton disabled={!facts.canSend || facts.busy} onClick={() => void facts.refresh()}><RefreshCw size={13} /> Actualizar</SecondaryButton>
                  </span>
                </div>
                <ProgressBar className="h-[6px]" value={(used / dailyLimit) * 100} />
                {facts.usage?.permission === false && (
                  <button type="button" onClick={() => void facts.openUsageSettings()} className="mt-2 text-sm font-semibold text-[color:var(--primary)] hover:underline">Conceder acceso al uso en el teléfono</button>
                )}
              </PanelBody>
            </Panel>

            <Panel>
              <PanelHeader>
                <div className="min-w-0"><PanelTitle>Rutinas programadas</PanelTitle><PanelDescription>Pausas que se repiten cada semana</PanelDescription></div>
                <IconTile tone="violet" className="h-[33px] w-[33px] rounded-[9px]"><Activity size={18} /></IconTile>
              </PanelHeader>
              <PanelBody className="flex flex-col">
                <ToggleRow label="Modo deberes" description="Lun–Vie · 16:00–18:00" checked={settings.homeworkMode} onChange={(value) => updateSettings(device.id, { homeworkMode: value }, { title: value ? 'Modo deberes activado' : 'Modo deberes desactivado', detail: device.name || device.model || 'Dispositivo familiar', tone: 'blue' })} />
                <ToggleRow label="Hora de descanso" description="Cada día · 21:00–07:00" checked={settings.bedtimeMode} onChange={(value) => updateSettings(device.id, { bedtimeMode: value }, { title: value ? 'Hora de descanso activada' : 'Hora de descanso desactivada', detail: device.name || device.model || 'Dispositivo familiar', tone: 'violet' })} />
                <ToggleRow label="Acceso pausado" description="Bloquea temporalmente el uso del teléfono" checked={settings.paused} onChange={(value) => updateSettings(device.id, { paused: value }, { title: value ? 'Acceso pausado' : 'Acceso reanudado', detail: device.name || device.model || 'Dispositivo familiar', tone: value ? 'amber' : 'mint' })} />
                <div className="flex items-center gap-[7px] pt-[13px] text-sm text-muted-foreground"><Check size={14} className="text-[color:var(--primary)]" /> Las llamadas de emergencia siguen disponibles.</div>
              </PanelBody>
            </Panel>
          </div>

          <Panel>
            <PanelHeader>
              <div className="min-w-0"><PanelTitle>Horario semanal</PanelTitle><PanelDescription>Ventanas configuradas para {device.name || device.model || 'este dispositivo'}</PanelDescription></div>
            </PanelHeader>
            <PanelBody>
              {chart.length ? <div className="grid grid-cols-7 gap-[10px] max-[560px]:gap-[5px]">
                {chart.map((day) => (
                  <div key={day.day} className="flex min-h-[118px] flex-col items-center gap-[10px] rounded-lg border border-border bg-muted px-[6px] py-3" title={`${day.day}: ${formatMinutes(day.minutes)} reales`}>
                    <span className="text-sm font-semibold text-muted-foreground">{day.day}</span>
                    <i className="h-[22px] w-full rounded bg-[color-mix(in_srgb,var(--primary)_24%,var(--background))]" />
                    <i className="mt-[6px] h-8 w-full rounded bg-[color-mix(in_srgb,var(--chart-2)_50%,var(--card))]" style={{ opacity: Math.max(0.25, day.minutes / Math.max(1, ...chart.map((entry) => entry.minutes))) }} />
                    <i className="h-[22px] w-full rounded bg-[color-mix(in_srgb,var(--chart-3)_44%,var(--card))]" />
                    <small className="mt-auto text-sm text-muted-foreground">{formatMinutes(day.minutes)}</small>
                  </div>
                ))}
              </div> : <EmptyState><Info size={18} /><p>La APK aún no ha devuelto datos reales de uso semanal.</p></EmptyState>}
              <div className="flex flex-wrap gap-[17px] pt-[6px]">
                <span className="flex items-center gap-[6px] text-sm text-muted-foreground"><i className="h-2 w-2 rounded-[2px] bg-[color:var(--chart-2)]" /> Tiempo de estudio</span>
                <span className="flex items-center gap-[6px] text-sm text-muted-foreground"><i className="h-2 w-2 rounded-[2px] bg-[color:var(--chart-3)]" /> Descanso</span>
              </div>
            </PanelBody>
          </Panel>
        </>
      )}
    </>
  );
}

export function WebSection() {
  const device = useSelectedDevice();
  const settings = useDeviceSettings(device?.id);
  const requests = useDeviceRequests(device?.id);
  const { events } = useDeviceEvents(device?.id);
  const resolveRequest = useFamilyStore((state) => state.resolveRequest);
  const addRequests = useFamilyStore((state) => state.addRequests);
  const updateSettings = useFamilyStore((state) => state.updateSettings);
  const details = sectionDetails.web;
  const pending = requests.filter((request) => request.status === 'pending');
  const detectedRequests = useMemo<AccessRequest[]>(() => {
    if (!device) return [];
    return events
      .filter((event) => /web|site|request|url|http/i.test(`${event.type} ${event.detail || ''}`))
      .map((event) => {
        const text = `${event.type} ${event.detail || ''}`;
        const site = text.match(/(?:https?:\/\/)?([\w.-]+\.[a-z]{2,})/i)?.[1] || 'sitio web';
        return {
          id: `event-${event.id}`,
          deviceId: device.id,
          site,
          detail: `Solicitud detectada en el dispositivo: ${event.detail || event.type}`,
          createdAt: event.created_at,
          status: 'pending' as const,
        };
      });
  }, [device, events]);
  useEffect(() => {
    if (device) addRequests(device.id, detectedRequests);
  }, [device, detectedRequests, addRequests]);

  return (
    <>
      <PageHeader eyebrow={details.eyebrow} title="Internet y aplicaciones" description={device ? `${details.description} · ${device.name || device.model || 'Dispositivo'}` : details.description} action={<DeviceSelector compact />} />

      <Separator />

      {!device ? (
        <EmptyState><Globe2 size={20} /><p>Selecciona un dispositivo para gestionar sus filtros.</p></EmptyState>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-[14px] max-[820px]:grid-cols-1">
            <Panel>
              <PanelHeader>
                <div className="min-w-0"><PanelTitle>Navegación segura</PanelTitle><PanelDescription>Filtros y revisión familiar</PanelDescription></div>
                <IconTile tone="blue" className="h-[33px] w-[33px] rounded-[9px]"><Globe2 size={18} /></IconTile>
              </PanelHeader>
              <PanelBody className="flex flex-col">
                <ToggleRow label="Búsqueda segura" description="Filtra resultados explícitos en buscadores compatibles." checked={settings.safeSearch} onChange={(value) => updateSettings(device.id, { safeSearch: value }, { title: value ? 'Búsqueda segura activada' : 'Búsqueda segura desactivada', detail: device.name || device.model || 'Dispositivo familiar', tone: value ? 'mint' : 'amber' })} />
                <ToggleRow label="Avisar sobre apps nuevas" description="Notifica cuando se instala una aplicación." checked={settings.newApps} onChange={(value) => updateSettings(device.id, { newApps: value }, { title: value ? 'Avisos de apps activados' : 'Avisos de apps desactivados', detail: device.name || device.model || 'Dispositivo familiar', tone: 'blue' })} />
                <ToggleRow label="Solicitudes de sitios web" description="El menor puede pedir acceso y ver el estado." checked={settings.webRequests} onChange={(value) => updateSettings(device.id, { webRequests: value }, { title: value ? 'Solicitudes web habilitadas' : 'Solicitudes web deshabilitadas', detail: device.name || device.model || 'Dispositivo familiar', tone: 'blue' })} />
              </PanelBody>
            </Panel>
            <Panel>
              <PanelHeader>
                <div className="min-w-0"><PanelTitle>Límites por categoría</PanelTitle><PanelDescription>Reglas familiares revisables</PanelDescription></div>
                <IconTile tone="violet" className="h-[33px] w-[33px] rounded-[9px]"><AppWindow size={18} /></IconTile>
              </PanelHeader>
              <PanelBody className="flex flex-col">
                <ToggleRow label="Redes sociales" description="30 min al día" checked={settings.categoryLimits.social} onChange={(value) => updateSettings(device.id, { categoryLimits: { social: value } }, { title: value ? 'Límite de redes activado' : 'Límite de redes desactivado', detail: device.name || device.model || 'Dispositivo familiar', tone: 'violet' })} />
                <ToggleRow label="Juegos" description="1 h al día · después de deberes" checked={settings.categoryLimits.games} onChange={(value) => updateSettings(device.id, { categoryLimits: { games: value } }, { title: value ? 'Límite de juegos activado' : 'Límite de juegos desactivado', detail: device.name || device.model || 'Dispositivo familiar', tone: 'violet' })} />
                <ToggleRow label="Educación" description="Siempre permitido" checked={settings.categoryLimits.education} onChange={(value) => updateSettings(device.id, { categoryLimits: { education: value } }, { title: value ? 'Acceso educativo permitido' : 'Acceso educativo restringido', detail: device.name || device.model || 'Dispositivo familiar', tone: 'mint' })} />
              </PanelBody>
            </Panel>
          </div>

          <Panel>
            <PanelHeader>
              <div className="min-w-0"><PanelTitle>Solicitudes recientes</PanelTitle><PanelDescription>Decisiones pendientes de {device.name || device.model || 'este dispositivo'}</PanelDescription></div>
              <span className="rounded-md bg-[color-mix(in_srgb,var(--chart-4)_17%,var(--background))] px-2 py-[5px] text-sm text-[color:var(--chart-4)]">{pending.length} {pending.length === 1 ? 'pendiente' : 'pendientes'}</span>
            </PanelHeader>
            <PanelBody className="flex flex-col">
              {requests.length > 0 ? (
                requests.map((request) => (
                  <article key={request.id} className="flex flex-wrap items-center gap-[11px] border-b border-border py-[12px] last:border-b-0">
                    <span className={cn('grid h-[33px] w-[33px] shrink-0 place-items-center rounded-full text-sm font-bold', request.status === 'approved' ? 'bg-[#c6eadf] text-[#1c4c40]' : request.status === 'denied' ? 'bg-[#f0d6d6] text-[#6a2f2f]' : 'bg-[#cdbcf4] text-[#493e6e]')}>
                      {request.site.slice(0, 1).toUpperCase()}
                    </span>
                    <span className="flex min-w-0 flex-1 flex-col gap-[5px]">
                      <strong className="text-base font-medium">Solicitud de acceso a <b className="font-semibold text-[color:var(--chart-2)]">{request.site}</b></strong>
                      <span className="text-sm text-muted-foreground">{formatRelativeTime(request.createdAt)} · {request.status === 'pending' ? 'Pendiente de revisión' : request.status === 'approved' ? 'Aprobada' : 'Rechazada'}</span>
                    </span>
                    {request.status === 'pending' ? (
                      <span className="flex gap-2">
                        <SecondaryButton onClick={() => resolveRequest(device.id, request.id, 'approved')}><Check size={14} /> Aprobar</SecondaryButton>
                        <SecondaryButton onClick={() => resolveRequest(device.id, request.id, 'denied')}>Rechazar</SecondaryButton>
                      </span>
                    ) : (
                      <span className="text-sm font-medium text-muted-foreground">{request.status === 'approved' ? 'Aprobada' : 'Rechazada'}</span>
                    )}
                  </article>
                ))
              ) : (
                <EmptyState><ShieldCheck size={19} /><p>No hay solicitudes registradas para este dispositivo.</p></EmptyState>
              )}
            </PanelBody>
          </Panel>

          <p className="flex items-center gap-[7px] text-sm leading-relaxed text-muted-foreground"><ShieldAlert size={14} className="shrink-0 text-[color:var(--chart-4)]" /> {settings.webRequests ? 'Las solicitudes aprobadas se reflejan en la actividad del dispositivo.' : 'Las solicitudes están deshabilitadas; activa la opción para recibirlas.'}</p>
        </>
      )}
    </>
  );
}

type TimelineItem = {
  id: string;
  title: string;
  detail: string;
  meta: string;
  time: string;
  tone: 'mint' | 'blue' | 'violet' | 'amber';
  icon: ElementType;
  createdAt: string;
};

function eventPresentation(type: string): Pick<TimelineItem, 'tone' | 'icon' | 'title'> {
  if (/limit|time|schedule/i.test(type)) return { tone: 'blue', icon: Clock3, title: 'Regla de tiempo actualizada' };
  if (/web|site|app|request/i.test(type)) return { tone: 'violet', icon: AppWindow, title: 'Actividad de aplicaciones' };
  if (/location|permission/i.test(type)) return { tone: 'amber', icon: MapPin, title: 'Permiso revisado' };
  if (/notif/i.test(type)) return { tone: 'amber', icon: Bell, title: 'Notificación del dispositivo' };
  if (/message|sms/i.test(type)) return { tone: 'blue', icon: MessageSquare, title: 'Mensaje registrado' };
  return { tone: 'mint', icon: ShieldCheck, title: 'Evento del dispositivo' };
}

export function ActivitySection() {
  const navigate = useNavigate();
  const device = useSelectedDevice();
  const { events } = useDeviceEvents(device?.id);
  const localActivity = useDeviceActivity(device?.id);
  const details = sectionDetails.activity;

  const items = useMemo<TimelineItem[]>(() => {
    const server: TimelineItem[] = events.map((event) => {
      const presentation = eventPresentation(event.type);
      return {
        id: `server-${event.id}`,
        ...presentation,
        detail: event.detail || event.type,
        meta: 'Evento del teléfono',
        time: formatRelativeTime(event.created_at),
        createdAt: event.created_at,
      };
    });
    const local: TimelineItem[] = localActivity.map((entry) => ({
      id: `local-${entry.id}`,
      title: entry.title,
      detail: entry.detail,
      meta: 'Cambio desde el panel',
      time: formatRelativeTime(entry.createdAt),
      tone: entry.tone,
      icon: entry.title.toLowerCase().includes('ubicación') ? MapPin : ShieldCheck,
      createdAt: entry.createdAt,
    }));
    return [...server, ...local].sort((left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime());
  }, [events, localActivity]);

  return (
    <>
      <PageHeader eyebrow={details.eyebrow} title="Actividad reciente" description={device ? `${details.description} · ${device.name || device.model || 'Dispositivo'}` : details.description} action={<DeviceSelector compact />} />

      <Separator />

      {!device ? (
        <EmptyState><Activity size={20} /><p>Selecciona un dispositivo para consultar su actividad.</p></EmptyState>
      ) : (
        <Panel>
          <PanelActionHeader
            title={`Eventos de ${device.name || device.model || 'este dispositivo'}`}
            description="Eventos del teléfono y cambios del panel"
            action={<SecondaryButton onClick={() => navigate(sectionDetails.devices.path)}>Gestionar <ArrowRight size={14} /></SecondaryButton>}
          />
          <PanelBody className="flex flex-col">
            {items.length > 0 ? items.map((item) => (
              <article key={item.id} className="flex min-h-[67px] items-center gap-3 border-b border-border last:border-b-0">
                <IconTile tone={item.tone} className="h-8 w-8 rounded-[9px]"><item.icon size={16} /></IconTile>
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <strong className="text-base font-semibold">{item.title}</strong>
                  <span className="text-sm text-muted-foreground">{item.detail}</span>
                  <small className="text-sm text-muted-foreground">{item.meta}</small>
                </span>
                <time className="whitespace-nowrap text-sm text-muted-foreground">{item.time}</time>
              </article>
            )) : (
              <EmptyState><Info size={19} /><p>Todavía no hay eventos para este dispositivo.</p></EmptyState>
            )}
          </PanelBody>
        </Panel>
      )}
    </>
  );
}

export function StorageSection() {
  const device = useSelectedDevice();
  const settings = useDeviceSettings(device?.id);
  const updateSettings = useFamilyStore((state) => state.updateSettings);
  const { openPairing } = useDashboardUI();
  const [filter, setFilter] = useState<MediaFilter>('all');
  const [query, setQuery] = useState('');
  const details = sectionDetails.storage;
  const facts = useDeviceFacts(device?.id, device?.online);
  const mediaItems = facts.media;
  const storage = facts.storage;
  const favorites = settings.favoriteMediaIds;
  const favoriteSet = useMemo(() => new Set(favorites), [favorites]);
  const counts = {
    photo: mediaItems.filter((item) => item.type === 'photo').length,
    video: mediaItems.filter((item) => item.type === 'video').length,
    audio: mediaItems.filter((item) => item.type === 'audio').length,
    favorites: favorites.length,
  };
  const filteredItems = useMemo(
    () => mediaItems.filter((item) => {
      const typeMatches = filter === 'all' || (filter === 'favorites' ? favoriteSet.has(item.id) : item.type === filter);
      return typeMatches && item.name.toLowerCase().includes(query.toLowerCase());
    }).slice(0, 32),
    [mediaItems, filter, query, favoriteSet]
  );
  const filterOptions = [
    { id: 'all' as const, label: 'Todos', icon: HardDrive },
    { id: 'photo' as const, label: 'Fotos', icon: ImageIcon },
    { id: 'video' as const, label: 'Vídeos', icon: Video },
    { id: 'audio' as const, label: 'Audio', icon: Music2 },
    { id: 'favorites' as const, label: 'Favoritos', icon: Star },
  ];

  const toggleFavorite = (item: MediaItem) => {
    if (!device) return;
    const next = favoriteSet.has(item.id) ? favorites.filter((id) => id !== item.id) : [...favorites, item.id];
    updateSettings(device.id, { favoriteMediaIds: next }, {
      title: favoriteSet.has(item.id) ? 'Archivo quitado de favoritos' : 'Archivo marcado como favorito',
      detail: item.name,
      tone: 'violet',
    });
  };

  return (
    <>
      <PageHeader eyebrow={details.eyebrow} title="Almacenamiento" description={device ? `${details.description} · ${device.name || device.model || 'Dispositivo'}` : details.description} action={<PrimaryButton onClick={openPairing}><Smartphone size={16} /> Vincular teléfono</PrimaryButton>} />

      <Separator />

      {!device ? (
        <EmptyState><HardDrive size={20} /><p>Selecciona un dispositivo para ver su resumen de archivos.</p></EmptyState>
      ) : (
        <>
          <div className="grid grid-cols-[minmax(0,1.35fr)_minmax(280px,.8fr)] gap-[14px] max-[820px]:grid-cols-1">
            <Panel>
              <PanelHeader>
                <div className="min-w-0"><PanelTitle>{device.name || device.model || 'Dispositivo familiar'}</PanelTitle><PanelDescription>StatFs y MediaStore del dispositivo</PanelDescription></div>
                <span className="flex items-center gap-2"><IconTile tone="blue" className="h-[34px] w-[34px] rounded-[9px]"><Smartphone size={19} /></IconTile><SecondaryButton disabled={!facts.canSend || facts.busy} onClick={() => void facts.refresh()} aria-label="Actualizar almacenamiento"><RefreshCw size={14} /></SecondaryButton></span>
              </PanelHeader>
              <PanelBody>
                {storage?.available ? (
                  <>
                    <div className="my-1 flex items-baseline gap-2">
                      <strong className="text-3xl font-semibold tracking-tight">{formatBytes(storage.used || 0)}</strong>
                      <span className="text-base text-muted-foreground">de {formatBytes(storage.total || 0)}</span>
                    </div>
                    <ProgressBar className="h-2" value={storage.percent || 0} />
                    <div className="grid grid-cols-2 gap-x-6 gap-y-[14px] pt-[17px]">
                      {[
                        { label: 'Imágenes', value: storage.media_available ? storage.images_bytes : null, dot: 'bg-[#67c9ad]' },
                        { label: 'Vídeos', value: storage.media_available ? storage.videos_bytes : null, dot: 'bg-[#a48ce5]' },
                        { label: 'Audio', value: storage.media_available ? storage.audio_bytes : null, dot: 'bg-[#70a1ee]' },
                        { label: 'Apps y otros', value: storage.media_available ? storage.other_bytes : null, dot: 'bg-[#e1ac60]' },
                      ].map(({ label, value, dot }) => (
                        <div key={label} className="flex items-center justify-between gap-[9px]">
                          <span className="flex items-center gap-[7px] text-sm text-muted-foreground"><i className={cn('h-[7px] w-[7px] shrink-0 rounded-[2px]', dot)} /> {label}</span>
                          <strong className="whitespace-nowrap text-sm font-semibold">{value == null ? '—' : formatBytes(value)}</strong>
                        </div>
                      ))}
                    </div>
                  </>
                ) : (
                  <EmptyState><HardDrive size={19} /><p>{facts.busy ? 'Consultando el almacenamiento real…' : 'La APK no ha devuelto estadísticas de almacenamiento.'}</p></EmptyState>
                )}
              </PanelBody>
            </Panel>

            <Panel>
              <PanelHeader className="flex-col items-start gap-0 px-[17px] pb-2 pt-[17px]">
                <IconTile tone="mint" className="h-[33px] w-[33px] rounded-[9px]"><ShieldCheck size={20} /></IconTile>
                <div className="mt-1">
                  <PanelTitle>Acceso protegido</PanelTitle>
                  <PanelDescription>La familia elige qué se comparte</PanelDescription>
                </div>
              </PanelHeader>
              <PanelBody>
                <ToggleRow
                  label="Compartir archivos"
                  description="Permite ver el resumen multimedia en el panel"
                  checked={settings.storageAccess}
                  onChange={(value) => updateSettings(device.id, { storageAccess: value }, { title: value ? 'Acceso a archivos habilitado' : 'Acceso a archivos deshabilitado', detail: device.name || device.model || 'Dispositivo familiar', tone: value ? 'mint' : 'amber' })}
                />
                <div className="flex flex-col gap-[11px] py-4">
                  {['Permiso explícito en el teléfono', 'Solo archivos multimedia seleccionados', 'Revocable en cualquier momento'].map((item) => (
                    <div key={item} className="flex items-center gap-2 text-sm text-muted-foreground">
                      <span className="grid h-[19px] w-[19px] shrink-0 place-items-center rounded-[6px] bg-[color-mix(in_srgb,var(--primary)_17%,var(--background))] text-[color:var(--primary)]"><ShieldCheck size={14} /></span>
                      {item}
                    </div>
                  ))}
                </div>
              </PanelBody>
            </Panel>
          </div>

          <Panel>
            <PanelHeader className="flex-wrap gap-3 px-[17px] pb-2 pt-[15px]">
              <div className="min-w-0"><PanelTitle>Archivos recientes</PanelTitle><PanelDescription>Archivos reales de la tarjeta · favoritos guardados por dispositivo</PanelDescription></div>
              <label className="flex h-8 w-[205px] max-w-full items-center gap-[7px] rounded-[7px] border border-border bg-background px-2 text-muted-foreground">
                <Search size={15} className="shrink-0" />
                <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar archivos" aria-label="Buscar archivos" className="h-full border-0 bg-transparent p-0 text-sm shadow-none focus-visible:ring-0 focus-visible:ring-offset-0" />
              </label>
            </PanelHeader>
            <PanelBody>
              <div className="flex flex-wrap gap-[6px] pb-[15px] pt-[2px]" role="tablist" aria-label="Filtrar archivos multimedia">
                {filterOptions.map(({ id, label, icon: Icon }) => (
                  <button key={id} type="button" role="tab" aria-selected={filter === id} onClick={() => setFilter(id)} className={cn('inline-flex min-h-[29px] items-center gap-[6px] rounded-[7px] border border-transparent bg-transparent px-[9px] text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground', filter === id && 'border-border bg-muted text-foreground')}>
                    <Icon size={15} /> {label}
                    <span className="grid min-w-4 place-items-center rounded-[5px] bg-background px-1 text-sm text-muted-foreground">{id === 'all' ? mediaItems.length : counts[id]}</span>
                  </button>
                ))}
              </div>
              {filteredItems.length > 0 ? (
                <div className="grid grid-cols-4 gap-3 max-[1120px]:grid-cols-3 max-[820px]:grid-cols-2">
                  {filteredItems.map((item) => (
                    <article key={item.id} className="min-w-0 overflow-hidden rounded-[9px] border border-border bg-card">
                      <MediaThumb deviceId={device.id} item={item} />
                      <div className="flex items-center gap-2 px-2 py-[9px]">
                        <span className="grid h-[25px] w-[25px] shrink-0 place-items-center rounded-md bg-muted text-muted-foreground">
                          {item.type === 'photo' ? <FileImage size={14} /> : item.type === 'video' ? <FileVideo2 size={14} /> : <FileAudio2 size={14} />}
                        </span>
                        <span className="flex min-w-0 flex-1 flex-col gap-1">
                          <strong className="truncate text-sm font-medium" title={item.path || item.name}>{item.name}</strong>
                          <span className="text-sm text-muted-foreground">{formatBytes(item.size)} · {formatMediaDate(item.date)}</span>
                        </span>
                        <button
                          type="button"
                          aria-label={favoriteSet.has(item.id) ? `Quitar ${item.name} de favoritos` : `Marcar ${item.name} como favorito`}
                          onClick={() => toggleFavorite(item)}
                          className={cn('grid h-8 w-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted', favoriteSet.has(item.id) && 'text-[color:var(--chart-4)]')}
                        >
                          <Star size={16} fill={favoriteSet.has(item.id) ? 'currentColor' : 'none'} />
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <EmptyState><Info size={18} /><p>{facts.busy ? 'Leyendo archivos del dispositivo…' : 'No hay archivos que coincidan con la búsqueda.'}</p></EmptyState>
              )}
            </PanelBody>
          </Panel>

          <SectionNote>Los archivos, tamaños y fechas provienen de la APK; los favoritos se guardan por dispositivo en este panel.</SectionNote>
        </>
      )}
    </>
  );
}
