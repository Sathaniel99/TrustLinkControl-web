import { create } from 'zustand';

export type ConfirmOptions = {
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
};

type ConfirmRequest = ConfirmOptions & { resolve: (ok: boolean) => void };

interface ConfirmState {
  request: ConfirmRequest | null;
  ask: (options: ConfirmOptions) => Promise<boolean>;
  answer: (ok: boolean) => void;
}

/** Cola de confirmación global para sustituir `window.confirm` con shadcn AlertDialog. */
export const useConfirmStore = create<ConfirmState>((set, get) => ({
  request: null,
  ask: (options) =>
    new Promise<boolean>((resolve) => {
      const previous = get().request;
      if (previous) previous.resolve(false);
      set({ request: { ...options, resolve } });
    }),
  answer: (ok) => {
    const current = get().request;
    if (!current) return;
    set({ request: null });
    current.resolve(ok);
  },
}));

export function confirmAction(options: ConfirmOptions): Promise<boolean> {
  return useConfirmStore.getState().ask(options);
}
