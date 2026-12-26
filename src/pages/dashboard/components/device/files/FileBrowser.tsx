import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDownUp, Download, FileText, Folder, Home, Image, Play, Radio, RefreshCw, Search, Trash2, Video } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Breadcrumb, BreadcrumbButton, BreadcrumbItem, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from '@/components/ui/breadcrumb';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Empty, EmptyDescription } from '@/components/ui/empty';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, type SelectOption } from '@/components/ui/select';
import { notify } from '@/lib/notifications';
import { confirmAction } from '@/store/confirm';
import { usePersistentState } from '@/hooks/usePersistentState';
import { base64ToUrl, formatBytes, formatTimestamp, guessMime, rangeUrl, type FileEntry } from '@/services/device/commands';
import { deviceSocket } from '@/services/realtime/deviceSocket';
import { cn } from '@/lib/utils';
import { PanelIntro } from '@/pages/dashboard/components/shared/PanelIntro';
import { downloadUrl, padTime, thumbnailMax } from '@/pages/dashboard/lib/device-utils';
import type { FileView, ImageQuality, RemoteCommand } from '@/pages/dashboard/types';
import { useAuthStore } from '@/store/auth';

const viewOptions: readonly SelectOption<FileView>[] = [
  { value: 'grid', label: 'Miniaturas' },
  { value: 'list', label: 'Lista' },
  { value: 'compact', label: 'Compacta' },
];
const sortOptions: readonly SelectOption<'name' | 'size' | 'date'>[] = [
  { value: 'date', label: 'Fecha' },
  { value: 'name', label: 'Nombre' },
  { value: 'size', label: 'Tamaño' },
];
const qualityOptions: readonly SelectOption<ImageQuality>[] = [
  { value: 'auto', label: 'Automática' },
  { value: 'high', label: 'Alta (1280 px)' },
  { value: 'medium', label: 'Media (720 px)' },
  { value: 'low', label: 'Baja (320 px)' },
  { value: 'full', label: 'Original' },
];

export function FileBrowser({ deviceId, runCommand, online, gallery = false }: { deviceId: string; runCommand: RemoteCommand; online: boolean; gallery?: boolean }) {
  const [files, setFiles] = useState<FileEntry[]>([]);
  const [path, setPath] = useState('');
  const [access, setAccess] = useState<boolean | null>(null);
  const [root, setRoot] = useState<string>('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [view, setView] = usePersistentState<FileView>('trustlink.ui.files.view', 'grid');
  const [quality, setQuality] = usePersistentState<ImageQuality>('trustlink.ui.files.quality', 'auto');
  const [thumbs, setThumbs] = useState<Record<string, { url: string; bytes: number; duration?: number; video?: boolean }>>({});
  const thumbsRef = useRef(thumbs);
  thumbsRef.current = thumbs;
  const thumbRequestsRef = useRef<Set<string>>(new Set());
  const [preview, setPreview] = useState<{ url: string; name: string; mime: string; size: number; expected: number; entry: FileEntry } | null>(null);
  const [streamEntry, setStreamEntry] = useState<FileEntry | null>(null);
  const token = useAuthStore((state) => state.token);
  const urlsRef = useRef<Set<string>>(new Set());
  const sentinelRef = useRef<HTMLLIElement | null>(null);
  const gridSentinelRef = useRef<HTMLDivElement | null>(null);
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const [sortBy, setSortBy] = usePersistentState<'name' | 'size' | 'date'>('trustlink.ui.files.sortBy', 'date');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(60);
  const fileKey = (entry: FileEntry) => `${entry.source}:${entry.path || entry.uri}`;

  const visibleFiles = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const filtered = files.filter((entry) => !needle || entry.name.toLowerCase().includes(needle));
    const sign = sortDir === 'asc' ? 1 : -1;
    return filtered.sort((left, right) => {
      if (left.is_directory !== right.is_directory) return left.is_directory ? -1 : 1;
      const value = sortBy === 'name'
        ? left.name.localeCompare(right.name, 'es')
        : sortBy === 'size'
          ? left.size - right.size
          : left.modified - right.modified;
      return value * sign;
    });
  }, [files, query, sortBy, sortDir]);
  const shownFiles = visibleFiles.slice(0, limit);
  // Firma estable de los medios visibles: evita relanzar la cola de miniaturas
  // en cada render (mostrar una miniatura ya provoca un render).
  const mediaSignature = useMemo(() => shownFiles
    .filter((entry) => {
      if (entry.is_directory) return false;
      const mime = guessMime(entry.name, entry.mime);
      return mime.startsWith('image/') || mime.startsWith('video/');
    })
    .map((entry) => `${entry.source}:${entry.path || entry.uri}`)
    .join('|'), [shownFiles]);

  useEffect(() => { setLimit(60); }, [path, query, sortBy, sortDir]);

  useEffect(() => {
    const nodes = [sentinelRef.current, gridSentinelRef.current].filter((node): node is HTMLLIElement | HTMLDivElement => !!node);
    if (!nodes.length || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setLimit((current) => Math.min(current + 60, visibleFiles.length));
      }
    }, { rootMargin: '240px' });
    for (const node of nodes) observer.observe(node);
    return () => observer.disconnect();
  }, [visibleFiles.length, limit]);

  const toggleSelected = (key: string) => setSelectedKeys((current) => {
    const next = new Set(current);
    if (next.has(key)) next.delete(key); else next.add(key);
    return next;
  });

  const bulkDelete = async () => {
    if (!selectedKeys.size) return;
    const targets = files.filter((entry) => selectedKeys.has(fileKey(entry)));
    if (!(await confirmAction({
      title: 'Eliminar elementos',
      description: `¿Eliminar ${targets.length} elemento(s) del dispositivo?`,
      confirmLabel: 'Eliminar',
      destructive: true,
    }))) return;
    for (const entry of targets) {
      await runCommand(entry.source === 'internal'
        ? 'file.delete'
        : 'file.delete', entry.source === 'internal'
        ? { path: entry.path }
        : { uri: entry.uri }, `Eliminar ${entry.name}`);
    }
    setSelectedKeys(new Set());
    notify.success('Eliminación completada', `${targets.length} elemento(s)`);
    await load();
  };

  const trackUrl = (url: string) => { urlsRef.current.add(url); return url; };
  useEffect(() => () => {
    for (const url of urlsRef.current) URL.revokeObjectURL(url);
    urlsRef.current.clear();
  }, []);

  const load = useCallback(async (targetPath = path) => {
    if (!online) return;
    setBusy(true);
    setError(null);
    setPreview(null);
    setStreamEntry(null);
    setThumbs((current) => {
      for (const thumb of Object.values(current)) URL.revokeObjectURL(thumb.url);
      return {};
    });
    try {
      const internal = await runCommand('internal.list', { path: targetPath }, 'Listar almacenamiento interno');
      // `internal.list` siempre responde un objeto, también cuando no hay
      // permiso (access=false, files=[]). Sin esta comprobación nunca se
      // consultaban las carpetas SAF y la sección quedaba vacía.
      const internalOk = internal?.access === true && Array.isArray(internal?.files);
      const saf = internalOk
        ? null
        : await runCommand('file.list', {}, 'Listar archivos compartidos');
      if (internal?.error) {
        setError(String(internal.error));
      } else if (!internalOk && saf?.error) {
        setError(String(saf.error));
      } else if (!internalOk && !(saf?.files || []).length) {
        setError('No hay acceso al almacenamiento interno ni a carpetas compartidas. Concede el permiso de archivos en la app.');
      }
      const internalFiles = internalOk ? (internal?.files || []) as FileEntry[] : [];
      const safFiles = (saf?.files || []) as FileEntry[];
      const combined = [...internalFiles, ...safFiles].filter((entry) => {
        if (!gallery) return true;
        const mime = guessMime(entry.name, entry.mime);
        return mime.startsWith('image/') || mime.startsWith('video/');
      });
      setFiles(combined);
      setPath(targetPath);
      if (internal) {
        setAccess(internal.access === true);
        setRoot(String(internal.path || root));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setBusy(false);
    }
  }, [online, path, root, gallery, runCommand]);

  useEffect(() => { void load(''); }, [deviceId, online, gallery]); // eslint-disable-line react-hooks/exhaustive-deps

  // Miniaturas bajo demanda: la APK reduce la imagen o extrae un fotograma del
  // vídeo antes de enviarlo por el WebSocket.
  useEffect(() => {
    if (!online || view === 'list') return;
    let cancelled = false;
    const media = shownFiles.filter((entry) => {
      if (entry.is_directory) return false;
      const mime = guessMime(entry.name, entry.mime);
      return mime.startsWith('image/') || mime.startsWith('video/');
    });
    void (async () => {
      for (const entry of media) {
        if (cancelled) return;
        const key = fileKey(entry);
        if (thumbsRef.current[key] || thumbRequestsRef.current.has(key)) continue;
        thumbRequestsRef.current.add(key);
        const mime = guessMime(entry.name, entry.mime);
        const isVideo = mime.startsWith('video/');
        const max = thumbnailMax(quality === 'full' ? 'low' : quality, entry.size);
        try {
          const params = {
            max,
            quality: isVideo ? 68 : 62,
            mime,
            name: entry.name,
          };
          const result = entry.source === 'internal'
            ? await deviceSocket.request<Record<string, any>>(deviceId, 'internal.thumbnail', { ...params, path: entry.path }, isVideo ? 30000 : 15000)
            : await deviceSocket.request<Record<string, any>>(deviceId, 'file.thumbnail', { ...params, uri: entry.uri }, isVideo ? 30000 : 15000);
          if (cancelled) return;
          if (result?.data) {
            const duration = Number(result.duration || 0);
            setThumbs((current) => ({
              ...current,
              [key]: {
                url: trackUrl(base64ToUrl(result.data, 'image/jpeg')),
                bytes: Number(result.size || 0),
                duration: duration > 0 ? duration : undefined,
                video: result.kind === 'video' || isVideo,
              },
            }));
          }
        } catch {
          /* la versión antigua de la APK no tiene este comando */
        } finally {
          thumbRequestsRef.current.delete(key);
        }
      }
    })();
    return () => { cancelled = true; };
  }, [mediaSignature, deviceId, online, view, quality]); // eslint-disable-line react-hooks/exhaustive-deps

  const open = async (entry: FileEntry) => {
    if (entry.is_directory) {
      await load(entry.path || entry.uri);
      return;
    }
    setBusy(true);
    setError(null);
    setStreamEntry(null);
    const mime = guessMime(entry.name, entry.mime);
    try {
      if (quality !== 'full' && mime.startsWith('image/')) {
        const max = thumbnailMax(quality, entry.size);
        const result = entry.source === 'internal'
          ? await runCommand('internal.thumbnail', { path: entry.path, max, quality: quality === 'low' ? 58 : 78 }, `Miniatura de ${entry.name}`)
          : await runCommand('file.thumbnail', { uri: entry.uri, max, quality: 78 }, `Miniatura de ${entry.name}`);
        if (result?.data) {
          setPreview({ url: trackUrl(base64ToUrl(result.data, 'image/jpeg')), name: entry.name, mime: 'image/jpeg', size: Number(result.size || 0), expected: Number(entry.size || 0), entry });
          return;
        }
      }
      if (mime.startsWith('video/') || mime.startsWith('audio/')) {
        setPreview({ url: '', name: entry.name, mime, size: Number(entry.size || 0), expected: Number(entry.size || 0), entry });
        setStreamEntry(entry);
        return;
      }
      const result = entry.source === 'internal'
        ? await runCommand('internal.read', { path: entry.path }, `Leer ${entry.name}`)
        : await runCommand('file.read', { uri: entry.uri }, `Leer ${entry.name}`);
      if (result?.data) {
        const size = Number(result.size || 0);
        const expected = Number(entry.size || 0);
        setPreview({ url: trackUrl(base64ToUrl(result.data, mime)), name: entry.name, mime, size, expected, entry });
        if (expected > 0 && size < expected) {
          setError(`El archivo llegó incompleto (${formatBytes(size)} de ${formatBytes(expected)}). Usa la descarga por rangos para archivos grandes.`);
        }
      } else if (result?.error) setError(String(result.error));
    } finally {
      setBusy(false);
    }
  };

  const segments = path.split('/').filter(Boolean);
  const crumbs = [{ label: 'Inicio', path: '' }, ...segments.map((segment, index) => ({
    label: segment,
    path: `/${segments.slice(0, index + 1).join('/')}`,
  }))];
  const previewLabel = preview?.mime.startsWith('image/') ? 'Imagen'
    : preview?.mime.startsWith('video/') ? 'Vídeo'
      : preview?.mime.startsWith('audio/') ? 'Audio' : 'Archivo';
  const rangeHref = (entry: FileEntry) => rangeUrl(deviceId, token, entry.source === 'internal'
    ? { path: entry.path, name: entry.name, size: entry.size }
    : { uri: entry.uri, name: entry.name, size: entry.size });

  const entryIcon = (entry: FileEntry) => {
    const mime = guessMime(entry.name, entry.mime);
    if (entry.is_directory) return <Folder size={17} className="shrink-0 text-[color:var(--primary)]" />;
    if (mime.startsWith('image/')) return <Image size={17} className="shrink-0 text-[color:var(--chart-2)]" />;
    if (mime.startsWith('video/')) return <Video size={17} className="shrink-0 text-[color:var(--chart-3)]" />;
    if (mime.startsWith('audio/')) return <Radio size={17} className="shrink-0 text-[color:var(--chart-4)]" />;
    return <FileText size={17} className="shrink-0 text-muted-foreground" />;
  };

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div className="shrink-0">
        <PanelIntro
          title={gallery ? 'Galería del dispositivo' : 'Archivos del teléfono'}
          description="Elige vista y calidad: imágenes y vídeos muestran miniatura generada en la APK. Los vídeos grandes se reproducen por HTTP con rangos."
        />
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <Select label="Vista" value={view} onValueChange={setView} options={viewOptions} />
        <Select label="Orden" value={sortBy} onValueChange={setSortBy} options={sortOptions} />
        <Button variant="outline" size="sm" onClick={() => setSortDir((value) => value === 'asc' ? 'desc' : 'asc')} title="Cambiar sentido del orden"><ArrowDownUp size={15} /> {sortDir === 'asc' ? 'Asc.' : 'Desc.'}</Button>
        <Select label="Calidad de miniaturas" value={quality} onValueChange={setQuality} options={qualityOptions} />
        <Label className="flex h-[33px] min-w-[160px] flex-1 items-center gap-2 rounded-lg border border-border bg-background/60 px-2 font-normal leading-none text-muted-foreground">
          <Search size={14} className="shrink-0" />
          <Input aria-label="Buscar archivos" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar archivos" className="h-full border-0 bg-transparent p-0 text-sm text-foreground placeholder:text-muted-foreground" />
        </Label>
        <Button variant="outline" size="sm" onClick={() => void load()} disabled={!online || busy}><RefreshCw size={15} className={busy ? 'animate-spin' : ''} /> Actualizar</Button>
        <Button variant="outline" size="sm" onClick={() => void bulkDelete()} disabled={!online || busy || !selectedKeys.size} title="Eliminar seleccionados"><Trash2 size={15} /> {selectedKeys.size || ''}</Button>
        <Badge variant="outline" className="border-border text-muted-foreground">{access === null ? 'Acceso: consultando' : access ? `Acceso interno: ${root || 'sí'}` : 'Solo archivos compartidos'}</Badge>
        <span className="ml-auto text-sm text-muted-foreground">{shownFiles.length}/{visibleFiles.length} elementos</span>
      </div>
      <Breadcrumb className="shrink-0 rounded-lg border border-border bg-muted/30 px-3 py-2">
        <BreadcrumbList>
          {crumbs.map((crumb, index) => (
            <BreadcrumbItem key={crumb.path || 'root'}>
              {index === crumbs.length - 1 ? (
                <BreadcrumbPage className="inline-flex items-center gap-1">
                  {index === 0 && <Home size={13} />}{crumb.label}
                </BreadcrumbPage>
              ) : (
                <>
                  <BreadcrumbButton onClick={() => void load(crumb.path)}>
                    {index === 0 && <Home size={13} className="mr-1 inline" />}{crumb.label}
                  </BreadcrumbButton>
                  <BreadcrumbSeparator />
                </>
              )}
            </BreadcrumbItem>
          ))}
        </BreadcrumbList>
      </Breadcrumb>
      <div className="shrink-0">
        {error && (
          <Alert variant="destructive" className="rounded-md px-3 py-2">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
      </div>
      {preview && (
        <div className="max-h-[45%] shrink-0 overflow-y-auto rounded-[10px] border border-border bg-muted/30 p-3">
          <div className="mb-2 flex flex-wrap items-center gap-2">
            <Badge variant="outline" className="border-border text-muted-foreground">{previewLabel}</Badge>
            <strong className="truncate text-sm text-foreground">{preview.name}</strong>
            <span className="text-sm text-muted-foreground">{formatBytes(preview.size)} / {formatBytes(preview.expected)}</span>
            {preview.url && <Button variant="link" size="xs" type="button" onClick={() => downloadUrl(preview.url, preview.name, false)} className="h-auto gap-1 p-0 text-sm"><Download size={14} /> Descargar</Button>}
            <Button variant="link" size="xs" type="button" onClick={() => downloadUrl(rangeHref(preview.entry), preview.name, true)} className="h-auto gap-1 p-0 text-sm"><Download size={14} /> Descargar completo</Button>
          </div>
          {preview.mime.startsWith('image/') && preview.url ? (
            <img src={preview.url} alt={preview.name} className="max-h-[420px] w-full rounded-md object-contain" />
          ) : streamEntry ? (
            <div className="flex flex-col gap-2">
              {preview.mime.startsWith('video/') ? (
                <video controls src={rangeHref(streamEntry)} className="max-h-[460px] w-full rounded-md bg-black" />
              ) : (
                <audio controls src={rangeHref(streamEntry)} className="w-full" />
              )}
              <p className="text-sm text-muted-foreground">Streaming HTTP con soporte <code>Range</code>: el navegador solicita solo los fragmentos necesarios.</p>
            </div>
          ) : (
            <div className="flex flex-col items-start gap-2 rounded-md border border-dashed border-border px-3 py-4 text-sm text-muted-foreground">
              <FileText size={20} />
              Vista previa no disponible para este tipo de archivo.
              <Button variant="outline" size="sm" onClick={() => downloadUrl(preview.url, preview.name, true)}><Download size={15} /> Descargar con confirmación</Button>
            </div>
          )}
        </div>
      )}
      {shownFiles.length > 0 ? view === 'list' ? (
        <ul className="flex min-h-0 flex-1 flex-col gap-1 overflow-y-auto rounded-[10px] border border-border">
          {shownFiles.map((entry) => {
            const key = fileKey(entry);
            const selected = selectedKeys.has(key);
            return (
              <li key={key} className={cn('flex items-center gap-2 px-3 py-2 text-sm hover:bg-muted', selected && 'bg-[color-mix(in_srgb,var(--primary)_14%,transparent)]')}>
                <Checkbox aria-label={`Seleccionar ${entry.name}`} checked={selected} onCheckedChange={() => toggleSelected(key)} />
                <Button variant="ghost" type="button" onClick={() => void open(entry)} title={`${entry.name}\n${formatTimestamp(entry.modified)}\n${guessMime(entry.name, entry.mime)}`} className="h-auto min-w-0 flex-1 justify-start gap-2 whitespace-normal rounded-none p-0 text-left font-normal">
                  {entryIcon(entry)}
                  <span className="min-w-0 flex-1 truncate text-foreground">{entry.name}</span>
                  <Badge variant="outline" className="border-border text-muted-foreground">{entry.source}</Badge>
                  <span className="text-muted-foreground">{entry.is_directory ? '-' : formatBytes(entry.size)}</span>
                </Button>
              </li>
            );
          })}
          {limit < visibleFiles.length && <li ref={sentinelRef} className="py-2 text-center text-xs text-muted-foreground">Cargando más…</li>}
        </ul>
      ) : (
        <div className={view === 'grid'
          ? 'grid min-h-0 flex-1 auto-rows-max content-start grid-cols-[repeat(auto-fill,minmax(128px,1fr))] gap-2 overflow-y-auto'
          : 'grid min-h-0 flex-1 auto-rows-max content-start grid-cols-[repeat(auto-fill,minmax(92px,1fr))] gap-1 overflow-y-auto'}>
          {shownFiles.map((entry) => {
            const key = fileKey(entry);
            const thumb = thumbs[key];
            const selected = selectedKeys.has(key);
            return (
              <div key={key} className={cn('relative', selected && 'ring-2 ring-[color:var(--primary)] rounded-lg')}>
                <Checkbox aria-label={`Seleccionar ${entry.name}`} checked={selected} onCheckedChange={() => toggleSelected(key)} className="absolute right-2 top-2 z-10" />
                <Button variant="ghost" type="button" onClick={() => void open(entry)}
                  className={view === 'grid'
                    ? 'flex h-auto w-full flex-col gap-1 justify-start overflow-hidden whitespace-normal rounded-lg border border-border bg-muted/20 p-2 text-left font-normal hover:border-[color:var(--primary)]'
                    : 'flex h-auto w-full min-w-0 items-start justify-start gap-1.5 overflow-hidden whitespace-normal rounded-md border border-border bg-muted/20 p-1.5 text-left font-normal hover:border-[color:var(--primary)]'}>
                  {!entry.is_directory && thumb ? (
                    <span className={cn('relative block overflow-hidden rounded', view === 'grid' ? 'w-full' : 'h-9 w-9 shrink-0')}>
                      <img src={thumb.url} alt="" className={view === 'grid' ? 'aspect-square w-full rounded object-cover' : 'h-9 w-9 rounded object-cover'} />
                      {thumb.video ? (
                        <>
                          <span className="pointer-events-none absolute inset-0 grid place-items-center">
                            <span className="grid h-7 w-7 place-items-center rounded-full bg-black/55 text-white"><Play size={13} fill="currentColor" /></span>
                          </span>
                          {thumb.duration ? (
                            <span className="pointer-events-none absolute bottom-0.5 right-0.5 rounded bg-black/70 px-1 text-[9px] font-medium leading-4 text-white">{padTime(thumb.duration / 1000)}</span>
                          ) : null}
                        </>
                      ) : null}
                    </span>
                  ) : (
                    <span className={view === 'grid' ? 'grid aspect-square w-full place-items-center rounded bg-muted' : 'grid h-9 w-9 shrink-0 place-items-center rounded bg-muted'}>{entryIcon(entry)}</span>
                  )}
                  <span className={view === 'grid' ? 'flex w-full flex-col gap-1' : 'flex min-w-0 flex-1 flex-col gap-0.5'}>
                    <span className="w-full truncate text-xs text-foreground" title={`${entry.name}\n${formatTimestamp(entry.modified)}\n${guessMime(entry.name, entry.mime)}`}>{entry.name}</span>
                    <span className="flex w-full items-center gap-1 text-[11px] text-muted-foreground">
                      <span className="truncate">{entry.is_directory ? 'Carpeta' : formatBytes(entry.size)}</span>
                      <Badge variant="outline" className="ml-auto shrink-0 border-border px-1 py-0 text-[9px] leading-4 text-muted-foreground">{entry.source === 'internal' ? 'interno' : 'SAF'}</Badge>
                    </span>
                  </span>
                </Button>
              </div>
            );
          })}
          {limit < visibleFiles.length && <div ref={gridSentinelRef} className="col-span-full py-2 text-center text-xs text-muted-foreground">Cargando más…</div>}
        </div>
      ) : (
        <Empty className="min-h-[150px] rounded-none border-0 p-6 text-base"><EmptyDescription>{busy ? 'Leyendo el dispositivo...' : visibleFiles.length ? 'Carga diferida: desplázate para ver más.' : 'No hay archivos para mostrar.'}</EmptyDescription></Empty>
      )}
    </div>
  );
}
