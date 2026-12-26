import { useCallback, useEffect, useRef, useState } from 'react';
import { Crosshair, Layers, MapPin, Navigation, RefreshCw, X } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, type SelectOption } from '@/components/ui/select';
import { notify } from '@/lib/notifications';
import { usePersistentState } from '@/hooks/usePersistentState';
import { formatTimestamp, type LocationData, type LocationStatus } from '@/services/device/commands';
import { LocationMap } from '@/pages/dashboard/components/device/location/LocationMap';
import { PanelIntro } from '@/pages/dashboard/components/shared/PanelIntro';
import { clamp, distanceMeters, makeId } from '@/pages/dashboard/lib/device-utils';
import type { Geofence, MapLayer, RemoteCommand } from '@/pages/dashboard/types';

const layerOptions: readonly SelectOption<MapLayer>[] = [
  { value: 'streets', label: 'Calles' },
  { value: 'satellite', label: 'Satélite' },
  { value: 'dark', label: 'Oscuro' },
];
const intervalOptions: readonly SelectOption<string>[] = [
  { value: '10', label: '10 s' },
  { value: '30', label: '30 s' },
  { value: '60', label: '1 min' },
  { value: '300', label: '5 min' },
];

export function LocationPanel({ deviceId, runCommand, online }: { deviceId: string; runCommand: RemoteCommand; online: boolean }) {
  const [status, setStatus] = useState<LocationStatus | null>(null);
  const [location, setLocation] = useState<LocationData | null>(() => {
    try {
      const raw = localStorage.getItem(`trustlink-location-${deviceId}`);
      return raw ? JSON.parse(raw) as LocationData : null;
    } catch {
      return null;
    }
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [warning, setWarning] = useState<string | null>(null);
  const [layer, setLayer] = usePersistentState<MapLayer>('trustlink.ui.location.layer', 'streets');
  const [tracking, setTracking] = useState(false);
  const [intervalSec, setIntervalSec] = usePersistentState<number>('trustlink.ui.location.interval', 30);
  const [fenceRadius, setFenceRadius] = useState(200);
  const [geofences, setGeofences] = useState<Geofence[]>(() => {
    try {
      const raw = localStorage.getItem(`trustlink-geofences-${deviceId}`);
      return raw ? JSON.parse(raw) as Geofence[] : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(`trustlink-geofences-${deviceId}`, JSON.stringify(geofences));
  }, [deviceId, geofences]);

  const load = useCallback(async () => {
    if (!online) return;
    setBusy(true);
    try {
      setStatus((await runCommand('location.status', {}, 'Estado de ubicación')) as LocationStatus | null);
    } finally {
      setBusy(false);
    }
  }, [online, runCommand]);

  useEffect(() => { void load(); }, [load]);

  const inFlight = useRef(false);

  const getLocation = useCallback(async () => {
    if (!online || inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    setError(null);
    setWarning(null);
    try {
      // El APK espera como máximo 30 s; el panel corta a los 40 s. Se deja
      // margen para que el dispositivo responda incluso usando la caché.
      const timeoutMs = clamp(intervalSec * 1000, 5000, 20_000);
      const result = await runCommand('location.get', { timeout_ms: timeoutMs }, 'Obtener ubicación') as LocationData | null;
      if (!result) return;
      if (result.error) {
        setError(String(result.error));
        return;
      }
      if (result.warning) setWarning(String(result.warning));
      else if (result.stale) setWarning('Se muestra la última posición conocida; no se obtuvo una nueva.');
      else if (result.provider === 'network' || (
        result.provider === 'fused' && typeof result.accuracy === 'number' && result.accuracy > 50
      )) setWarning('Posición aproximada por red móvil. Para más precisión, activa el GPS y sal al aire libre.');
      setLocation(result);
      setGeofences((current) => current.map((fence) => ({
        ...fence,
        inside: typeof result.lat === 'number' && typeof result.lon === 'number'
          ? distanceMeters(fence.lat, fence.lon, result.lat, result.lon) <= fence.radius
          : false,
      })));
      localStorage.setItem(`trustlink-location-${deviceId}`, JSON.stringify(result));
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }, [deviceId, online, runCommand, intervalSec]);

  useEffect(() => {
    if (!tracking || !online) return;
    void getLocation();
    const timer = setInterval(() => void getLocation(), Math.max(5, intervalSec) * 1000);
    return () => clearInterval(timer);
  }, [tracking, online, intervalSec, getLocation]);

  const addGeofence = () => {
    if (typeof location?.lat !== 'number' || typeof location?.lon !== 'number') {
      setError('Obtén una posición antes de crear una geocerca.');
      return;
    }
    const radius = clamp(fenceRadius, 50, 10000);
    setGeofences((current) => [...current, {
      id: makeId(),
      label: `Zona ${current.length + 1}`,
      lat: location.lat as number,
      lon: location.lon as number,
      radius,
      inside: true,
    }]);
    notify.success('Geocerca creada', `Radio ${radius} m en la posición actual`);
  };

  const enable = async () => {
    setBusy(true);
    try {
      await runCommand('location.enable', {}, 'Activar ubicación');
      await load();
    } finally {
      setBusy(false);
    }
  };

  const flags: { label: string; value: boolean | undefined }[] = [
    { label: 'Permiso', value: status?.permission },
    { label: 'GPS', value: status?.gps_enabled },
    { label: 'Red', value: status?.network_enabled },
    { label: 'Acceso fino', value: status?.fine_location },
    { label: 'Device owner', value: status?.device_owner },
  ];

  return (
    <div className="flex h-full min-h-0 flex-col gap-3">
      <div className="shrink-0">
        <PanelIntro title="Ubicación del dispositivo" description="La APK comprueba permisos y estado del GPS antes de solicitar una posición nueva. Mapa con Mapcn: calles y modo oscuro con Carto, satélite con ArcGIS." />
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <Button variant="outline" size="sm" onClick={() => void load()} disabled={!online || busy}><RefreshCw size={15} /> Estado</Button>
        <Button variant="outline" size="sm" onClick={() => void getLocation()} disabled={!online || busy}><Navigation size={15} /> Obtener posición</Button>
        <Button variant="outline" size="sm" onClick={() => void enable()} disabled={!online || busy}><MapPin size={15} /> Activar ubicación</Button>
        <Button variant="outline" size="sm" onClick={() => setTracking((value) => !value)} disabled={!online} title="Consultar la posición de forma periódica"><Crosshair size={15} /> {tracking ? 'Detener seguimiento' : 'Seguir'}</Button>
        <Select label="Intervalo" value={String(intervalSec)} onValueChange={(value) => setIntervalSec(Number(value))} options={intervalOptions} />
        <Select label="Capa" value={layer} onValueChange={setLayer} options={layerOptions} />
        <Label className="flex h-[33px] items-center gap-2 rounded-lg border border-border bg-background/60 px-2 text-sm font-normal text-muted-foreground">
          Radio
          <Input type="number" min={50} max={10000} step={50} aria-label="Radio de la geocerca en metros" value={fenceRadius} onChange={(event) => setFenceRadius(Number(event.target.value))} className="h-full w-16 border-0 bg-transparent p-0 text-foreground" />
          m
        </Label>
        <Button variant="outline" size="sm" onClick={addGeofence} disabled={!online || typeof location?.lat !== 'number'} title="Crear geocerca en la posición actual"><Layers size={15} /> Geocerca</Button>
        <div className="ml-auto flex flex-wrap gap-1">
          {flags.map(({ label, value }) => (
            <Badge key={label} variant={value === true ? 'success' : value === false ? 'destructive' : 'outline'} className="gap-1 border-border text-muted-foreground">
              {label} <strong>{value === undefined ? '?' : value ? 'sí' : 'no'}</strong>
            </Badge>
          ))}
        </div>
      </div>
      <div className="shrink-0">
        {error && (
          <Alert variant="destructive" className="rounded-md px-3 py-2">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}
        {warning && (
          <Alert className="rounded-md border-amber-500/40 bg-amber-500/10 px-3 py-2">
            <AlertDescription className="text-amber-700 dark:text-amber-400">{warning}</AlertDescription>
          </Alert>
        )}
      </div>
      <div className="min-h-[260px] flex-1 overflow-hidden">
        <LocationMap lat={location?.lat} lon={location?.lon} accuracy={location?.accuracy} layer={layer} geofences={geofences} onLocate={getLocation} />
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm text-muted-foreground">
        <span className="inline-flex items-center gap-1 font-medium text-foreground"><MapPin size={14} className="text-[color:var(--primary)]" /> Última posición</span>
        <span className="font-mono">{location?.lat ?? '?'}, {location?.lon ?? '?'}</span>
        <span>Proveedor: {location?.provider || '-'}</span>
        <span>Precisión: {location?.accuracy ?? '-'} m</span>
        <span>{location?.time ? formatTimestamp(location.time) : '-'}</span>
      </div>
      {geofences.length > 0 && (
        <div className="flex shrink-0 flex-wrap gap-2">
          {geofences.map((fence) => (
            <Badge key={fence.id} variant={fence.inside ? 'success' : 'outline'} className="gap-2 border-border">
              <Crosshair size={12} /> {fence.label} · {fence.radius} m · {fence.inside ? 'dentro' : 'fuera'}
              <Button variant="ghost" size="icon-xs" type="button" aria-label={`Eliminar ${fence.label}`} onClick={() => setGeofences((current) => current.filter((item) => item.id !== fence.id))} className="h-auto w-auto rounded p-0 hover:text-destructive"><X size={12} /></Button>
            </Badge>
          ))}
        </div>
      )}
    </div>
  );
}
