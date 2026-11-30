import { useState } from 'react';
import { ArrowLeft, Clock3, RefreshCw, WifiOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { formatRelativeTime } from '@/lib/format';
import type { Device as DeviceData } from '@/store/devices';

/** Panel único que sustituye a las apps cuando el dispositivo lleva ≥2 min desconectado. */
export function OfflinePanel({
  device, onBack, onRefresh,
}: {
  device: DeviceData;
  onBack: () => void;
  onRefresh: () => Promise<void>;
}) {
  const [checking, setChecking] = useState(false);

  const check = async () => {
    setChecking(true);
    try {
      await onRefresh();
    } finally {
      setChecking(false);
    }
  };

  return (
    <Empty className="h-full min-h-[240px] rounded-xl border border-border bg-card/60 p-6">
      <EmptyHeader>
        <EmptyMedia variant="icon" className="bg-[color-mix(in_srgb,var(--chart-4)_18%,var(--background))] text-[color:var(--chart-4)]">
          <WifiOff size={22} />
        </EmptyMedia>
        <EmptyTitle>Dispositivo desconectado</EmptyTitle>
        <EmptyDescription>
          <span className="block">Lleva 2 minutos o más sin conexión.</span>
          <span className="mt-1 inline-flex items-center gap-1">
            <Clock3 size={12} /> Última conexión: {formatRelativeTime(device.last_seen_at)}
          </span>
          <span className="mt-2 block">
            Las aplicaciones están desactivadas para no enviar peticiones innecesarias. Vuelve a conectar el teléfono para recuperarlas.
          </span>
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent className="flex-row flex-wrap justify-center gap-2">
        <Button size="sm" variant="outline" disabled={checking} onClick={() => void check()}>
          <RefreshCw size={14} className={checking ? 'animate-spin' : ''} /> Comprobar presencia
        </Button>
        <Button size="sm" variant="link" onClick={onBack}>
          <ArrowLeft size={14} /> Volver a dispositivos
        </Button>
      </EmptyContent>
    </Empty>
  );
}
