import { Label } from '@/components/ui/label';
import { useState } from 'react';
import { Wifi, WifiOff } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { useDeviceStore } from '@/store/devices';
import type { Device as DeviceData } from '@/store/devices';

export function DeviceHeader({
  device, onlineWs, connected, blocked, sessionId, busy, onStart, onEnd,
  canManageMinor = false, minorBusy = false, onToggleMinor,
}: {
  device: DeviceData;
  onlineWs: boolean | null;
  connected: boolean;
  blocked: boolean;
  sessionId: string | null;
  busy: boolean;
  onStart: () => void;
  onEnd: () => void;
  /** Solo el dueño puede marcar el dispositivo como de menor. */
  canManageMinor?: boolean;
  minorBusy?: boolean;
  onToggleMinor?: (isMinor: boolean) => void;
}) {
  const renameDevice = useDeviceStore((state) => state.renameDevice);
  const [renaming, setRenaming] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [nameError, setNameError] = useState<string | null>(null);

  const saveName = async () => {
    const name = draftName.trim();
    if (!name || name.length > 80) {
      setNameError('El nombre debe tener entre 1 y 80 caracteres.');
      return;
    }
    setSavingName(true);
    setNameError(null);
    try {
      await renameDevice(device.id, name);
      setRenaming(false);
    } catch {
      setNameError('No se pudo guardar el nombre.');
    } finally {
      setSavingName(false);
    }
  };

  return (
    // El nombre del dispositivo ya está en la navbar; aquí solo van las acciones.
    <div className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant={blocked ? 'destructive' : device.online ? 'success' : 'secondary'} className="gap-[6px] text-xs">
          {blocked || !device.online ? <WifiOff size={12} /> : <Wifi size={12} />}
          {blocked ? 'Desconectado ≥2 min' : device.online ? 'En línea' : 'Desconectado'}
        </Badge>
        <Badge variant={connected ? 'success' : 'outline'} className="gap-[6px] border-border text-xs text-muted-foreground">
          WS {connected ? 'conectado' : 'sin conexión'}
        </Badge>
        {onlineWs !== null && <Badge variant="outline" className="border-border text-xs text-muted-foreground">Presencia: {onlineWs ? 'activa' : 'inactiva'}</Badge>}
        {canManageMinor && (
          <Label
            className="flex items-center gap-2 text-xs font-normal text-muted-foreground"
            title="Marca el dispositivo como de menor para que un administrador pueda abrir una sesión de acceso auditada."
          >
            <Switch
              size="sm"
              aria-label="Dispositivo de menor"
              checked={!!device.is_minor}
              disabled={minorBusy}
              onCheckedChange={(value) => onToggleMinor?.(value)}
            />
            Menor
          </Label>
        )}
        {renaming ? (
          <div className="flex flex-wrap items-center gap-2">
            <Input
              aria-label="Nuevo nombre del dispositivo"
              value={draftName}
              maxLength={80}
              onChange={(event) => { setDraftName(event.target.value); setNameError(null); }}
              onKeyDown={(event) => { if (event.key === 'Enter') void saveName(); }}
              className="h-8 w-[190px] text-xs"
            />
            <Button size="sm" className="h-8 text-xs" disabled={savingName || !draftName.trim()} onClick={() => void saveName()}>Guardar</Button>
            <Button variant="outline" size="sm" className="h-8 text-xs" disabled={savingName} onClick={() => { setRenaming(false); setNameError(null); }}>Cancelar</Button>
            {nameError && <span className="w-full text-xs text-destructive">{nameError}</span>}
          </div>
        ) : (
          <>
            <Button variant="outline" size="sm" className="h-8 text-xs" onClick={() => { setDraftName(device.name || device.model || ''); setNameError(null); setRenaming(true); }}>Renombrar</Button>
            {sessionId ? (
              <Button variant="outline" size="sm" className="h-8 text-xs" disabled={busy} onClick={onEnd}>Finalizar sesión</Button>
            ) : (
              <Button size="sm" className="h-8 text-xs" disabled={busy || blocked} title={blocked ? 'Dispositivo desconectado' : undefined} onClick={onStart}>Iniciar sesión remota</Button>
            )}
          </>
        )}
      </div>
    </div>
  );
}
