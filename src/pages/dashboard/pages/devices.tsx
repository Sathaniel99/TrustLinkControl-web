import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import * as DropdownMenu from '@radix-ui/react-dropdown-menu';
import { ArrowRight, Check, MapPin, MoreVertical, Pause, Pencil, Play, ShieldAlert, Smartphone } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from '@/components/ui/empty';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { cn } from '@/lib/utils';
import { formatMinutes, formatRelativeTime } from '@/lib/format';
import { revokeDevice } from '@/services/devices/devicesService';
import type { Device as DeviceData } from '@/store/devices';
import { useDeviceStore } from '@/store/devices';
import { useFamilyStore } from '@/store/family';
import { sectionDetails } from '@/components/dashboard/dashboard-types';
import { toneStyles } from '@/components/dashboard/dashboard-tokens';
import { PageHeader } from '@/components/dashboard/ui';
import { useDashboardUI } from '@/pages/dashboard/layout/DashboardLayout';
import { cardClass, primaryButtonClass, secondaryButtonClass } from '@/pages/dashboard/components/sections/shared';
import { DASHBOARD_SECTION_PATHS } from '@/app/route-paths';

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
      <PageHeader eyebrow={details.eyebrow} title="Teléfonos de la familia" description={details.description} action={<Button className={primaryButtonClass} onClick={openPairing}><Smartphone size={16} /> Vincular dispositivo</Button>} />

      <Separator />

      {!ordered.length ? (
        <Empty className="min-h-[150px] gap-2 !rounded-none !border-0 !p-0 text-base text-muted-foreground">
          <EmptyHeader className="max-w-none gap-2">
            <EmptyMedia className="mb-0"><Smartphone size={20} /></EmptyMedia>
            <EmptyDescription className="text-base">No hay dispositivos vinculados. Usa tu Parent ID en la app Android.</EmptyDescription>
          </EmptyHeader>
        </Empty>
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
              <Card key={device.id} className={cn(cardClass, selected && 'border-[color:var(--primary)] ring-2 ring-[color-mix(in_srgb,var(--primary)_28%,transparent)]')}>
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
                    <button type="button" aria-label={`Ver detalle de ${name}`} title="Ver detalle" onClick={() => { selectDevice(device.id); navigate(DASHBOARD_SECTION_PATHS.device(device.id)); }} className="grid h-7 w-7 place-items-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground">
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
                    <Button variant="outline" className={cn(secondaryButtonClass, 'h-8 text-xs')} disabled={busyId === device.id || !draftName.trim()} onClick={() => void saveName(device)}>Guardar</Button>
                    <Button variant="outline" className={cn(secondaryButtonClass, 'h-8 text-xs')} disabled={busyId === device.id} onClick={() => { setEditingId(null); setNameError(null); }}>Cancelar</Button>
                    {nameError && <span className="w-full text-sm text-destructive">{nameError}</span>}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
