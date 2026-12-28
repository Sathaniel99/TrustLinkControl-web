import { useState } from 'react';
import { RefreshCw, WifiOff } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { useSessionStatus } from '@/hooks/useSessionStatus';
import { sessionKeepAlive } from '@/services/auth/keepAlive';
import { useAuthStore } from '@/store/auth';

/** Aviso global de indisponibilidad del servidor: la sesión local se conserva. */
export function SessionStatusBanner() {
  const { connectivity } = useSessionStatus();
  const isAuthed = useAuthStore((state) => state.isAuthed());
  const [retrying, setRetrying] = useState(false);

  if (connectivity !== 'degraded' || !isAuthed) return null;

  const retry = async () => {
    setRetrying(true);
    try {
      await sessionKeepAlive();
    } finally {
      setRetrying(false);
    }
  };

  return (
    <Alert
      className="fixed inset-x-0 bottom-0 z-50 rounded-none border-x-0 border-b-0 border-t border-destructive/50 bg-card shadow-lg"
      aria-live="polite"
    >
      <WifiOff className="size-4 text-destructive" />
      <AlertTitle>Servidor no disponible</AlertTitle>
      <AlertDescription className="flex flex-wrap items-center gap-3">
        <span>Mantenemos tu sesión iniciada y reintentaremos automáticamente.</span>
        <Button
          type="button"
          size="sm"
          variant="outline"
          disabled={retrying}
          onClick={() => void retry()}
        >
          <RefreshCw className={`size-3.5 ${retrying ? 'animate-spin' : ''}`} />
          {retrying ? 'Comprobando…' : 'Reintentar ahora'}
        </Button>
      </AlertDescription>
    </Alert>
  );
}
