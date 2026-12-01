import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Clock3, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { ADMIN_ACCESS_REASON_LABELS, type AdminAccessReason } from '@/types/admin';

function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function AdminAccessBanner({
  expiresAt,
  reason,
  expired,
  ending,
  onEnd,
}: {
  expiresAt: string | null;
  reason: string | null;
  expired: boolean;
  ending: boolean;
  onEnd: () => void;
}) {
  const expiresMs = useMemo(() => {
    if (!expiresAt) return null;
    const value = Date.parse(expiresAt);
    return Number.isFinite(value) ? value : null;
  }, [expiresAt]);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (expiresMs == null) return;
    const timer = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [expiresMs]);

  const remaining = expiresMs == null ? null : expiresMs - now;
  const isExpired = expired || (remaining != null && remaining <= 0);
  const reasonLabel = reason && reason in ADMIN_ACCESS_REASON_LABELS
    ? ADMIN_ACCESS_REASON_LABELS[reason as AdminAccessReason]
    : null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm">
      <div className="flex min-w-0 items-center gap-3">
        <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-amber-500/15 text-amber-700 dark:text-amber-300">
          {isExpired ? <AlertTriangle size={18} /> : <ShieldAlert size={18} />}
        </div>
        <div className="min-w-0">
          <p className="font-medium text-foreground">Acceso de administrador{reasonLabel ? ` · ${reasonLabel}` : ''}</p>
          <p className="flex items-center gap-1 text-xs text-muted-foreground">
            <Clock3 size={13} />
            {isExpired
              ? 'La sesión de acceso ha expirado.'
              : remaining == null
                ? 'Sesión temporal activa.'
                : `Expira en ${formatCountdown(remaining)}.`}
          </p>
        </div>
      </div>
      <Button variant="outline" size="sm" disabled={ending} onClick={onEnd}>
        {ending ? 'Finalizando...' : 'Finalizar acceso'}
      </Button>
    </div>
  );
}
