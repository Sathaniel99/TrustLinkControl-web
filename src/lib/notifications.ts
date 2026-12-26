/** Fachada global de notificaciones sobre el toast manager de shadcn/Base UI. */
import { toast } from '@/components/ui/toast';

export type NotificationType = 'success' | 'error' | 'warning' | 'info' | 'loading';

const DEFAULT_TIMEOUT: Record<NotificationType, number> = {
  success: 4200,
  error: 6000,
  warning: 5200,
  info: 5200,
  loading: 0,
};

function show(type: NotificationType, title: string, description?: string, timeout?: number): void {
  toast.add({
    title,
    type,
    timeout: timeout ?? DEFAULT_TIMEOUT[type],
    ...(description ? { description } : {}),
  });
}

export const notify = {
  success: (title: string, description?: string, timeout?: number) => show('success', title, description, timeout),
  error: (title: string, description?: string, timeout?: number) => show('error', title, description, timeout),
  warning: (title: string, description?: string, timeout?: number) => show('warning', title, description, timeout),
  info: (title: string, description?: string, timeout?: number) => show('info', title, description, timeout),
  loading: (title: string, description?: string) => show('loading', title, description),
};

/** Extrae el mensaje legible de un error HTTP/JS y emite un toast de error. */
export function notifyFromError(error: unknown, title = 'No se pudo completar la operación'): string {
  const err = error as { response?: { data?: { error?: unknown } }; message?: unknown } | null;
  const fromServer = err?.response?.data?.error;
  const detail =
    typeof fromServer === 'string' && fromServer
      ? fromServer
      : typeof err?.message === 'string' && err.message
        ? err.message
        : 'Inténtalo de nuevo';
  notify.error(title, detail);
  return detail;
}
