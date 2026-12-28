import { Activity, Check, Clock3, Info, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from '@/components/ui/empty';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Slider } from '@/components/ui/slider';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { formatMinutes } from '@/lib/format';
import { useDeviceFacts } from '@/hooks/useDeviceFacts';
import { useSelectedDevice } from '@/store/devices';
import { useDeviceSettings, useFamilyStore } from '@/store/family';
import { DeviceSelector } from '@/components/dashboard/DeviceSelector';
import { sectionDetails } from '@/components/dashboard/dashboard-types';
import { IconTile, PageHeader } from '@/components/dashboard/DashboardUi';
import { MockDataBadge } from '@/components/dashboard/MockDataBadge';
import { cardClass, cardContentClass, cardHeaderClass, secondaryButtonClass } from '@/pages/dashboard/components/sections/SectionStyles';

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
        <Empty className="min-h-[150px] gap-2 !rounded-none !border-0 !p-0 text-base text-muted-foreground">
          <EmptyHeader className="max-w-none gap-2">
            <EmptyMedia className="mb-0"><Clock3 size={20} /></EmptyMedia>
            <EmptyDescription className="text-base">Selecciona un dispositivo para configurar sus tiempos.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-[14px] max-[820px]:grid-cols-1">
            <Card className={cardClass}>
              <CardHeader className={cardHeaderClass}>
                <div className="min-w-0"><div className="flex items-center gap-2"><CardTitle className="text-lg font-semibold tracking-tight text-foreground">Límite diario de pantalla</CardTitle><MockDataBadge compact /></div><CardDescription className="mt-1 text-base text-muted-foreground">{device.name || device.model || 'Dispositivo'} · de lunes a viernes</CardDescription></div>
                <IconTile tone="mint" className="h-[33px] w-[33px] rounded-[9px]"><Clock3 size={18} /></IconTile>
              </CardHeader>
              <CardContent className={cardContentClass}>
                <div className="my-2 flex items-baseline gap-[7px]">
                  <strong className="text-3xl font-semibold tracking-tight">{formatMinutes(dailyLimit)}</strong>
                  <span className="text-base text-muted-foreground">por día</span>
                </div>
                <Slider
                  min={60}
                  max={360}
                  step={15}
                  value={[dailyLimit]}
                  aria-label="Límite diario"
                  onValueChange={(next) => updateSettings(device.id, { dailyLimitMinutes: Array.isArray(next) ? Number(next[0]) : Number(next) })}
                  onValueCommitted={logLimit}
                />
                <div className="mt-[6px] flex justify-between text-sm text-muted-foreground"><span>1 h</span><span>6 h</span></div>
                <div className="mb-2 mt-[21px] flex flex-wrap items-center justify-between gap-2 text-sm text-muted-foreground">
                  <span>Hoy · {facts.usage?.available ? 'UsageStatsManager' : 'sin datos reales'}</span>
                  <span className="flex items-center gap-2">
                    <strong className="font-medium text-foreground">{formatMinutes(used)} usados</strong>
                    {facts.usage?.available !== true && <MockDataBadge compact />}
                    <Button variant="outline" className={secondaryButtonClass} disabled={!facts.canSend || facts.busy} onClick={() => void facts.refresh()}><RefreshCw size={13} /> Actualizar</Button>
                  </span>
                </div>
                <Progress className="h-[6px] [&_[data-slot=progress-track]]:h-full" value={Math.max(0, Math.min(100, (used / dailyLimit) * 100))} />
                {facts.usage?.permission === false && (
                  <Button variant="link" type="button" onClick={() => void facts.openUsageSettings()} className="mt-2 h-auto p-0 text-sm font-semibold text-[color:var(--primary)] hover:underline">Conceder acceso al uso en el teléfono</Button>
                )}
              </CardContent>
            </Card>

            <Card className={cardClass}>
              <CardHeader className={cardHeaderClass}>
                <div className="min-w-0"><div className="flex items-center gap-2"><CardTitle className="text-lg font-semibold tracking-tight text-foreground">Rutinas programadas</CardTitle><MockDataBadge compact /></div><CardDescription className="mt-1 text-base text-muted-foreground">Pausas que se repiten cada semana</CardDescription></div>
                <IconTile tone="violet" className="h-[33px] w-[33px] rounded-[9px]"><Activity size={18} /></IconTile>
              </CardHeader>
              <CardContent className={cn(cardContentClass, 'flex flex-col')}>
                <div className="flex min-h-[60px] items-center justify-between gap-[15px] border-b border-border py-[11px] last:border-b-0">
                  <Label htmlFor="time-homework" className="flex min-w-0 flex-col gap-[5px]">
                    <span className="text-base font-semibold text-foreground">Modo deberes</span>
                    <span className="text-sm leading-[1.45] text-muted-foreground">Lun–Vie · 16:00–18:00</span>
                  </Label>
                  <Switch id="time-homework" aria-label="Modo deberes" checked={settings.homeworkMode} onCheckedChange={(value) => updateSettings(device.id, { homeworkMode: value }, { title: value ? 'Modo deberes activado' : 'Modo deberes desactivado', detail: device.name || device.model || 'Dispositivo familiar', tone: 'blue' })} />
                </div>
                <div className="flex min-h-[60px] items-center justify-between gap-[15px] border-b border-border py-[11px] last:border-b-0">
                  <Label htmlFor="time-bedtime" className="flex min-w-0 flex-col gap-[5px]">
                    <span className="text-base font-semibold text-foreground">Hora de descanso</span>
                    <span className="text-sm leading-[1.45] text-muted-foreground">Cada día · 21:00–07:00</span>
                  </Label>
                  <Switch id="time-bedtime" aria-label="Hora de descanso" checked={settings.bedtimeMode} onCheckedChange={(value) => updateSettings(device.id, { bedtimeMode: value }, { title: value ? 'Hora de descanso activada' : 'Hora de descanso desactivada', detail: device.name || device.model || 'Dispositivo familiar', tone: 'violet' })} />
                </div>
                <div className="flex min-h-[60px] items-center justify-between gap-[15px] border-b border-border py-[11px] last:border-b-0">
                  <Label htmlFor="time-paused" className="flex min-w-0 flex-col gap-[5px]">
                    <span className="text-base font-semibold text-foreground">Acceso pausado</span>
                    <span className="text-sm leading-[1.45] text-muted-foreground">Bloquea temporalmente el uso del teléfono</span>
                  </Label>
                  <Switch id="time-paused" aria-label="Acceso pausado" checked={settings.paused} onCheckedChange={(value) => updateSettings(device.id, { paused: value }, { title: value ? 'Acceso pausado' : 'Acceso reanudado', detail: device.name || device.model || 'Dispositivo familiar', tone: value ? 'amber' : 'mint' })} />
                </div>
                <div className="flex items-center gap-[7px] pt-[13px] text-sm text-muted-foreground"><Check size={14} className="text-[color:var(--primary)]" /> Las llamadas de emergencia siguen disponibles.</div>
              </CardContent>
            </Card>
          </div>

          <Card className={cardClass}>
            <CardHeader className={cardHeaderClass}>
              <div className="min-w-0"><div className="flex items-center gap-2"><CardTitle className="text-lg font-semibold tracking-tight text-foreground">Horario semanal</CardTitle><MockDataBadge compact /></div><CardDescription className="mt-1 text-base text-muted-foreground">Ventanas configuradas para {device.name || device.model || 'este dispositivo'}</CardDescription></div>
            </CardHeader>
            <CardContent className={cardContentClass}>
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
              </div> : (
                <Empty className="min-h-[150px] gap-2 !rounded-none !border-0 !p-0 text-base text-muted-foreground">
                  <EmptyHeader className="max-w-none gap-2">
                    <EmptyMedia className="mb-0"><Info size={18} /></EmptyMedia>
                    <EmptyDescription className="text-base">La APK aún no ha devuelto datos reales de uso semanal.</EmptyDescription>
                  </EmptyHeader>
                </Empty>
              )}
              <div className="flex flex-wrap gap-[17px] pt-[6px]">
                <span className="flex items-center gap-[6px] text-sm text-muted-foreground"><i className="h-2 w-2 rounded-[2px] bg-[color:var(--chart-2)]" /> Tiempo de estudio <MockDataBadge compact /></span>
                <span className="flex items-center gap-[6px] text-sm text-muted-foreground"><i className="h-2 w-2 rounded-[2px] bg-[color:var(--chart-3)]" /> Descanso <MockDataBadge compact /></span>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </>
  );
}
