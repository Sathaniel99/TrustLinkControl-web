import type { PointerEvent as ReactPointerEvent, ReactNode } from 'react';
import { Maximize2, Minimize2, Minus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { notify } from '@/lib/notifications';
import { cn } from '@/lib/utils';
import type { DeviceTab } from '@/pages/dashboard/lib/device-tabs';
import { MIN_WINDOW_HEIGHT, MIN_WINDOW_WIDTH } from '@/pages/dashboard/lib/device-desktop';
import { clamp, snapTarget } from '@/pages/dashboard/lib/device-utils';
import type { DesktopBounds, DesktopRect, DesktopWindowState } from '@/pages/dashboard/types';

export function DesktopWindow({
  windowState, tab, subtitle, bounds, onFocus, onMinimize, onClose, onToggleMaximize, onGeometry, onSnapPreview, children,
}: {
  windowState: DesktopWindowState;
  tab: DeviceTab;
  subtitle: string;
  bounds: DesktopBounds;
  onFocus: () => void;
  onMinimize: () => void;
  onClose: () => void;
  onToggleMaximize: () => void;
  onGeometry: (rect: DesktopRect) => void;
  onSnapPreview?: (rect: DesktopRect | null) => void;
  children: ReactNode;
}) {
  const Icon = tab.icon;
  const width = windowState.maximized ? bounds.width : Math.min(windowState.width, bounds.width);
  const height = windowState.maximized ? bounds.height : Math.min(windowState.height, bounds.height);
  const x = windowState.maximized ? 0 : clamp(windowState.x, 0, Math.max(0, bounds.width - width));
  const y = windowState.maximized ? 0 : clamp(windowState.y, 0, Math.max(0, bounds.height - height));

  const startDrag = (event: ReactPointerEvent<HTMLDivElement>) => {
    if ((event.target as HTMLElement).closest('button') || windowState.maximized) return;
    event.preventDefault();
    onFocus();
    const origin = { px: event.clientX, py: event.clientY, x, y };
    let target: DesktopRect | null = null;
    const move = (pointer: PointerEvent) => {
      const rect = {
        x: clamp(origin.x + pointer.clientX - origin.px, 0, Math.max(0, bounds.width - width)),
        y: clamp(origin.y + pointer.clientY - origin.py, 0, Math.max(0, bounds.height - height)),
        width,
        height,
      };
      target = snapTarget(rect, bounds);
      onSnapPreview?.(target);
      onGeometry(rect);
    };
    const stop = () => {
      onSnapPreview?.(null);
      if (target) {
        onGeometry(target);
        notify.info('Ventana ajustada', `${Math.round(target.width)}×${Math.round(target.height)}`);
      }
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', stop);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', stop);
  };

  const startResize = (event: ReactPointerEvent<HTMLDivElement>, direction: 'e' | 's' | 'se') => {
    if (windowState.maximized) return;
    event.preventDefault();
    event.stopPropagation();
    onFocus();
    const origin = { px: event.clientX, py: event.clientY, width, height };
    const move = (pointer: PointerEvent) => {
      const rect: DesktopRect = { x, y, width, height };
      if (direction === 'e' || direction === 'se') {
        const maxWidth = Math.max(MIN_WINDOW_WIDTH, bounds.width - x);
        rect.width = clamp(origin.width + pointer.clientX - origin.px, Math.min(MIN_WINDOW_WIDTH, maxWidth), maxWidth);
      }
      if (direction === 's' || direction === 'se') {
        const maxHeight = Math.max(MIN_WINDOW_HEIGHT, bounds.height - y);
        rect.height = clamp(origin.height + pointer.clientY - origin.py, Math.min(MIN_WINDOW_HEIGHT, maxHeight), maxHeight);
      }
      onGeometry(rect);
    };
    const stop = () => {
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', stop);
    };
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', stop);
  };

  return (
    <section
      onPointerDown={onFocus}
      aria-label={`Ventana ${tab.label}`}
      className={cn(
        'absolute flex flex-col overflow-hidden rounded-xl border border-border bg-card shadow-2xl ring-1 ring-black/20',
        windowState.minimized && 'hidden',
      )}
      style={{ left: x, top: y, width, height, zIndex: windowState.z }}
    >
      <div
        onPointerDown={startDrag}
        onDoubleClick={onToggleMaximize}
        className={cn(
          'flex h-9 shrink-0 select-none items-center gap-2 border-b border-border bg-muted/70 px-3',
          windowState.maximized ? 'cursor-default' : 'cursor-move',
        )}
      >
        <Icon size={14} className="shrink-0 text-[color:var(--primary)]" />
        <span className="truncate text-sm font-semibold text-foreground">{tab.label}</span>
        <span className="ml-2 hidden truncate text-xs text-muted-foreground sm:block">{subtitle}</span>
        <div className="ml-auto flex shrink-0 gap-1">
          <Button
            variant="ghost"
            size="icon-xs"
            type="button"
            aria-label={`Minimizar ${tab.label}`}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={onMinimize}
            className="h-6 w-6 rounded-md text-muted-foreground hover:bg-background/70 hover:text-foreground"
          >
            <Minus size={13} />
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            type="button"
            aria-label={windowState.maximized ? `Restaurar ${tab.label}` : `Maximizar ${tab.label}`}
            title={windowState.maximized ? 'Restaurar' : 'Maximizar'}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={onToggleMaximize}
            className="h-6 w-6 rounded-md text-muted-foreground hover:bg-background/70 hover:text-foreground"
          >
            {windowState.maximized ? <Minimize2 size={12} /> : <Maximize2 size={12} />}
          </Button>
          <Button
            variant="ghost"
            size="icon-xs"
            type="button"
            aria-label={`Cerrar ${tab.label}`}
            onPointerDown={(event) => event.stopPropagation()}
            onClick={onClose}
            className="h-6 w-6 rounded-md text-muted-foreground hover:bg-destructive/20 hover:text-destructive"
          >
            <X size={13} />
          </Button>
        </div>
      </div>
      <div className="min-h-0 flex-1 overflow-auto p-4">{children}</div>
      {!windowState.maximized && (
        <>
          <div
            aria-hidden="true"
            onPointerDown={(event) => startResize(event, 'e')}
            className="absolute bottom-3 right-0 top-9 w-[6px] cursor-ew-resize hover:bg-[color-mix(in_srgb,var(--primary)_22%,transparent)]"
          />
          <div
            aria-hidden="true"
            onPointerDown={(event) => startResize(event, 's')}
            className="absolute bottom-0 left-0 right-3 h-[6px] cursor-ns-resize hover:bg-[color-mix(in_srgb,var(--primary)_22%,transparent)]"
          />
          <div
            aria-hidden="true"
            onPointerDown={(event) => startResize(event, 'se')}
            className="absolute bottom-0 right-0 h-[14px] w-[14px] cursor-nwse-resize rounded-tl-md bg-[color-mix(in_srgb,var(--primary)_35%,transparent)]"
          />
        </>
      )}
    </section>
  );
}
