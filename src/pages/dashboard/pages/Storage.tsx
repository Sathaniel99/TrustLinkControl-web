import { useEffect, useMemo, useRef, useState } from 'react';
import { AudioLines, FileAudio2, FileImage, FileVideo2, HardDrive, Image as ImageIcon, Info, Music2, Play, RefreshCw, Search, ShieldCheck, Smartphone, Star, Video } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Empty, EmptyDescription, EmptyHeader, EmptyMedia } from '@/components/ui/empty';
import { Input } from '@/components/ui/input';
import { Item, ItemContent, ItemDescription } from '@/components/ui/item';
import { Label } from '@/components/ui/label';
import { Progress } from '@/components/ui/progress';
import { Separator } from '@/components/ui/separator';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import { deviceCommands, formatBytes } from '@/services/device/commands';
import { useDeviceFacts, type RealMediaItem } from '@/hooks/useDeviceFacts';
import { useSelectedDevice } from '@/store/devices';
import { useDeviceSettings, useFamilyStore } from '@/store/family';
import { sectionDetails } from '@/components/dashboard/dashboard-types';
import { IconTile, PageHeader } from '@/components/dashboard/DashboardUi';
import { MockDataBadge } from '@/components/dashboard/MockDataBadge';
import { useDashboardUI } from '@/pages/dashboard/layout/DashboardLayout';
import { cardClass, cardContentClass, cardHeaderClass, secondaryButtonClass } from '@/pages/dashboard/components/sections/SectionStyles';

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
      <PageHeader eyebrow={details.eyebrow} title="Almacenamiento" description={device ? `${details.description} · ${device.name || device.model || 'Dispositivo'}` : details.description} action={<Button onClick={openPairing}><Smartphone size={16} /> Vincular teléfono</Button>} />

      <Separator />

      {!device ? (
        <Empty className="min-h-[150px] gap-2 !rounded-none !border-0 !p-0 text-base text-muted-foreground">
          <EmptyHeader className="max-w-none gap-2">
            <EmptyMedia className="mb-0"><HardDrive size={20} /></EmptyMedia>
            <EmptyDescription className="text-base">Selecciona un dispositivo para ver su resumen de archivos.</EmptyDescription>
          </EmptyHeader>
        </Empty>
      ) : (
        <>
          <div className="grid grid-cols-[minmax(0,1.35fr)_minmax(280px,.8fr)] gap-[14px] max-[820px]:grid-cols-1">
            <Card className={cardClass}>
              <CardHeader className={cardHeaderClass}>
                <div className="min-w-0"><CardTitle className="text-lg font-semibold tracking-tight text-foreground">{device.name || device.model || 'Dispositivo familiar'}</CardTitle><CardDescription className="mt-1 text-base text-muted-foreground">StatFs y MediaStore del dispositivo</CardDescription></div>
                <span className="flex items-center gap-2"><IconTile tone="blue" className="h-[34px] w-[34px] rounded-[9px]"><Smartphone size={19} /></IconTile><Button variant="outline" className={secondaryButtonClass} disabled={!facts.canSend || facts.busy} onClick={() => void facts.refresh()} aria-label="Actualizar almacenamiento"><RefreshCw size={14} /></Button></span>
              </CardHeader>
              <CardContent className={cardContentClass}>
                {storage?.available ? (
                  <>
                    <div className="my-1 flex items-baseline gap-2">
                      <strong className="text-3xl font-semibold tracking-tight">{formatBytes(storage.used || 0)}</strong>
                      <span className="text-base text-muted-foreground">de {formatBytes(storage.total || 0)}</span>
                    </div>
                    <Progress className="h-2 [&_[data-slot=progress-track]]:h-full" value={Math.max(0, Math.min(100, storage.percent || 0))} />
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
                  <Empty className="min-h-[150px] gap-2 !rounded-none !border-0 !p-0 text-base text-muted-foreground">
                    <EmptyHeader className="max-w-none gap-2">
                      <EmptyMedia className="mb-0"><HardDrive size={19} /></EmptyMedia>
                      <EmptyDescription className="text-base">{facts.busy ? 'Consultando el almacenamiento real…' : 'La APK no ha devuelto estadísticas de almacenamiento.'}</EmptyDescription>
                    </EmptyHeader>
                  </Empty>
                )}
              </CardContent>
            </Card>

            <Card className={cardClass}>
              <CardHeader className={cn(cardHeaderClass, 'flex-col items-start gap-0 pb-2 pt-[17px]')}>
                <IconTile tone="mint" className="h-[33px] w-[33px] rounded-[9px]"><ShieldCheck size={20} /></IconTile>
                <div className="mt-1">
                  <CardTitle className="text-lg font-semibold tracking-tight text-foreground">Acceso protegido</CardTitle>
                  <CardDescription className="mt-1 text-base text-muted-foreground">La familia elige qué se comparte</CardDescription>
                </div>
              </CardHeader>
              <CardContent className={cardContentClass}>
                <div className="flex min-h-[60px] items-center justify-between gap-[15px] border-b border-border py-[11px] last:border-b-0">
                  <Label htmlFor="storage-access" className="flex min-w-0 flex-col gap-[5px]">
                    <span className="flex flex-wrap items-center gap-2 text-base font-semibold text-foreground">Compartir archivos <MockDataBadge compact /></span>
                    <span className="text-sm leading-[1.45] text-muted-foreground">Permite ver el resumen multimedia en el panel</span>
                  </Label>
                  <Switch id="storage-access" aria-label="Compartir archivos" checked={settings.storageAccess} onCheckedChange={(value) => updateSettings(device.id, { storageAccess: value }, { title: value ? 'Acceso a archivos habilitado' : 'Acceso a archivos deshabilitado', detail: device.name || device.model || 'Dispositivo familiar', tone: value ? 'mint' : 'amber' })} />
                </div>
                <div className="flex flex-col gap-[11px] py-4">
                  {['Permiso explícito en el teléfono', 'Solo archivos multimedia seleccionados', 'Revocable en cualquier momento'].map((item) => (
                    <div key={item} className="flex items-center gap-2 text-sm text-muted-foreground">
                      <span className="grid h-[19px] w-[19px] shrink-0 place-items-center rounded-[6px] bg-[color-mix(in_srgb,var(--primary)_17%,var(--background))] text-[color:var(--primary-ink)]"><ShieldCheck size={14} /></span>
                      {item}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          <Card className={cardClass}>
            <CardHeader className={cn(cardHeaderClass, 'flex-wrap gap-3 pb-2')}>
              <div className="min-w-0"><CardTitle className="text-lg font-semibold tracking-tight text-foreground">Archivos recientes</CardTitle><CardDescription className="mt-1 text-base text-muted-foreground">Archivos reales de la tarjeta · favoritos guardados por dispositivo</CardDescription></div>
              <Label className="flex h-8 w-[205px] max-w-full items-center gap-[7px] rounded-[7px] border border-border bg-background px-2 font-normal leading-none text-muted-foreground">
                <Search size={15} className="shrink-0" />
                <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar archivos" aria-label="Buscar archivos" className="h-full border-0 bg-transparent p-0 text-sm shadow-none focus-visible:ring-0 focus-visible:ring-offset-0" />
              </Label>
            </CardHeader>
            <CardContent className={cardContentClass}>
              <div className="flex flex-wrap gap-[6px] pb-[15px] pt-[2px]" role="tablist" aria-label="Filtrar archivos multimedia">
                {filterOptions.map(({ id, label, icon: Icon }) => (
                  <Button key={id} type="button" variant="outline" size="sm" role="tab" aria-selected={filter === id} onClick={() => setFilter(id)} className={cn('h-auto min-h-[29px] gap-[6px] rounded-[7px] border-transparent bg-transparent px-[9px] text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground', filter === id && 'border-border bg-muted text-foreground')}>
                    <Icon size={15} /> {label}
                    <span className="flex items-center gap-1.5">
                      <span className="grid min-w-4 place-items-center rounded-[5px] bg-background px-1 text-sm text-muted-foreground">{id === 'all' ? mediaItems.length : counts[id]}</span>
                      {id === 'favorites' && <MockDataBadge compact />}
                    </span>
                  </Button>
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
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          type="button"
                          aria-label={favoriteSet.has(item.id) ? `Quitar ${item.name} de favoritos` : `Marcar ${item.name} como favorito`}
                          onClick={() => toggleFavorite(item)}
                          className={cn('h-8 w-8 shrink-0 rounded-md text-muted-foreground hover:bg-muted', favoriteSet.has(item.id) && 'text-[color:var(--chart-4)]')}
                        >
                          <Star size={16} fill={favoriteSet.has(item.id) ? 'currentColor' : 'none'} />
                        </Button>
                      </div>
                    </article>
                  ))}
                </div>
              ) : (
                <Empty className="min-h-[150px] gap-2 !rounded-none !border-0 !p-0 text-base text-muted-foreground">
                  <EmptyHeader className="max-w-none gap-2">
                    <EmptyMedia className="mb-0"><Info size={18} /></EmptyMedia>
                    <EmptyDescription className="text-base">{facts.busy ? 'Leyendo archivos del dispositivo…' : 'No hay archivos que coincidan con la búsqueda.'}</EmptyDescription>
                  </EmptyHeader>
                </Empty>
              )}
            </CardContent>
          </Card>

          <Item className="w-full gap-[7px] rounded-none border-0 bg-transparent p-0" size="xs">
            <ItemContent className="flex-row items-center gap-[7px]">
              <ShieldCheck size={14} className="shrink-0 text-[color:var(--primary)]" />
              <ItemDescription className="line-clamp-none text-sm leading-relaxed text-muted-foreground">Los archivos, tamaños y fechas provienen de la APK; los favoritos se guardan por dispositivo en este panel.</ItemDescription>
            </ItemContent>
          </Item>
        </>
      )}
    </>
  );
}
