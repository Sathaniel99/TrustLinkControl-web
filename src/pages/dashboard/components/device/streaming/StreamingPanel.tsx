import { useState } from 'react';
import { Circle, Monitor, Play, Square, Volume2, VolumeX } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { useRemoteStream } from '@/hooks/useRemoteStream';
import { PanelIntro } from '@/pages/dashboard/components/shared/PanelIntro';

export function StreamingPanel({ deviceId, online }: { deviceId: string; online: boolean }) {
  const stream = useRemoteStream(deviceId);
  const [muted, setMuted] = useState(true);
  const active = stream.state === 'streaming' || stream.state === 'starting';

  return (
    <div className="flex flex-col gap-4">
      <PanelIntro title="Duplicar pantalla" description="Envía el vídeo de la pantalla del dispositivo al navegador mediante WebRTC. La primera vez debes conceder captura de pantalla en la APK." />
      <div className="flex flex-wrap items-center gap-2">
        {active
          ? <Button variant="outline" size="sm" onClick={() => stream.stop()}><Square size={15} /> Detener transmisión</Button>
          : <Button variant="outline" size="sm" onClick={() => void stream.start()} disabled={!online}><Play size={15} /> Iniciar transmisión</Button>}
        <Button variant="outline" size="sm" onClick={() => setMuted((value) => !value)}>{muted ? <VolumeX size={15} /> : <Volume2 size={15} />}{muted ? 'Activar sonido' : 'Silenciar'}</Button>
        <Badge variant={active ? 'success' : 'outline'} className="border-border text-muted-foreground"><Circle size={10} className={active ? 'fill-current' : ''} /> WebRTC: {stream.state}</Badge>
      </div>
      {stream.error && (
        <Alert variant="destructive" className="rounded-md px-3 py-2">
          <AlertDescription>{stream.error}</AlertDescription>
        </Alert>
      )}
      {stream.error?.includes('captura de pantalla') && (
        <div className="rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-sm text-amber-500">
          En la tablet abre <strong>Permisos y acceso → Permitir captura de pantalla → Comenzar ahora</strong> y vuelve a iniciar la transmisión.
        </div>
      )}
      {active ? (
        <video ref={stream.videoRef} autoPlay playsInline muted={muted} className="aspect-video w-full rounded-xl border border-border bg-black" />
      ) : (
        <div className="flex aspect-video flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border bg-muted/20 text-sm text-muted-foreground">
          <Monitor size={28} />
          {online ? 'Pulsa «Iniciar transmisión» para duplicar la pantalla' : 'Sin conexión con el dispositivo'}
        </div>
      )}
    </div>
  );
}
