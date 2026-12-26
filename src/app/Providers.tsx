import type { ReactNode } from 'react';
import { Toaster } from '@/components/ui/toast';
import { TooltipProvider } from '@/components/ui/tooltip';
import { ErrorBoundary } from '@/app/ErrorBoundary';
import { GlobalConfirmDialog } from '@/app/GlobalConfirmDialog';
import { useSessionSync } from '@/hooks/useSessionSync';

/** Providers globales: sesión, tooltips, toasts, confirmaciones y captura de errores. */
export function Providers({ children }: { children: ReactNode }) {
  useSessionSync();
  return (
    <ErrorBoundary>
      <TooltipProvider>
        {children}
        <Toaster />
        <GlobalConfirmDialog />
      </TooltipProvider>
    </ErrorBoundary>
  );
}

export default Providers;
