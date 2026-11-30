import type { ReactNode } from 'react';
import { Toaster } from '@/components/ui/toast';
import { TooltipProvider } from '@/components/ui/tooltip';
import { ErrorBoundary } from '@/app/ErrorBoundary';

/** Providers globales: tooltips, sistema de toasts y captura de errores. */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <ErrorBoundary>
      <TooltipProvider>
        {children}
        <Toaster />
      </TooltipProvider>
    </ErrorBoundary>
  );
}

export default Providers;
