import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ArrowLeft, Home, PanelLeftClose, PanelLeftOpen, Search, Star } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useThemeStore } from '@/store/theme';
import { cn } from '@/lib/utils';
import { DeviceTabContent } from '@/pages/dashboard/components/device/DeviceTabContent';
import { DesktopStatusIndicators } from '@/pages/dashboard/components/shared/DesktopStatusIndicators';
import { DesktopWindow } from '@/pages/dashboard/components/shared/DesktopWindow';
import { OfflinePanel } from '@/pages/dashboard/components/shared/OfflinePanel';
import { useIceIndicator } from '@/pages/dashboard/hooks/useIceIndicator';
import { deviceTabs } from '@/pages/dashboard/lib/device-tabs';
import { exclusiveApps, MIN_WINDOW_HEIGHT, MIN_WINDOW_WIDTH } from '@/pages/dashboard/lib/device-desktop';
import type { DesktopBounds, DesktopRect, DesktopWindowState, DeviceTabId, RemoteCommand, UpdateSettings } from '@/pages/dashboard/types';
import type { Device as DeviceData } from '@/store/devices';
import type { DeviceSettings, RemoteSession } from '@/store/family';

export function DeviceDesktop({
  header, banner, onBack, title, subtitle, device, settings, updateSettings, sessions, onCommand, canSend,
  blocked, onRefreshPresence, deviceId,
}: {
  header: ReactNode;
  banner?: ReactNode;
  onBack: () => void;
  title: string;
  subtitle: string;
  device: DeviceData;
  settings: DeviceSettings;
  updateSettings: UpdateSettings;
  sessions: RemoteSession[];
  onCommand: RemoteCommand;
  canSend: boolean;
  blocked: boolean;
  onRefreshPresence: () => Promise<void>;
  deviceId: string;
}) {
  const workspaceRef = useRef<HTMLDivElement>(null);
  const iceState = useIceIndicator();
  const theme = useThemeStore((state) => state.theme);
  const [bounds, setBounds] = useState<DesktopBounds>({ width: 1000, height: 640 });
  const [windows, setWindows] = useState<DesktopWindowState[]>(() => {
    const fallback: DesktopWindowState[] = [
      { id: 'overview', app: 'overview', x: 24, y: 20, width: 760, height: 520, z: 1, minimized: false, maximized: false },
    ];
    try {
      const raw = localStorage.getItem(`trustlink-desktop-${deviceId}`);
      const parsed = raw ? JSON.parse(raw) as DesktopWindowState[] : [];
      const valid = parsed.filter((item) => item && typeof item.id === 'string'
        && deviceTabs.some((tab) => tab.id === item.app) && Number.isFinite(item.x) && Number.isFinite(item.y)
        && Number.isFinite(item.width) && Number.isFinite(item.height));
      return valid.length ? valid.map((item) => ({
        ...item,
        width: Math.max(MIN_WINDOW_WIDTH, item.width),
        height: Math.max(MIN_WINDOW_HEIGHT, item.height),
        minimized: false,
      })) : fallback;
    } catch {
      return fallback;
    }
  });
  const topZRef = useRef(Math.max(1, ...windows.map((item) => item.z || 0)));
  const [snapPreview, setSnapPreview] = useState<DesktopRect | null>(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [sidebarQuery, setSidebarQuery] = useState('');
  const [favorites, setFavorites] = useState<DeviceTabId[]>(() => {
    try {
      const raw = localStorage.getItem(`trustlink-desktop-favorites-${deviceId}`);
      const parsed = raw ? JSON.parse(raw) as string[] : [];
      return parsed.filter((value): value is DeviceTabId => deviceTabs.some((tab) => tab.id === value));
    } catch {
      return [];
    }
  });
  const [clock, setClock] = useState(() => new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }));

  useEffect(() => {
    localStorage.setItem(`trustlink-desktop-${deviceId}`, JSON.stringify(windows));
  }, [deviceId, windows]);

  useEffect(() => {
    localStorage.setItem(`trustlink-desktop-favorites-${deviceId}`, JSON.stringify(favorites));
  }, [deviceId, favorites]);

  useEffect(() => {
    const node = workspaceRef.current;
    if (!node) return;
    const measure = () => {
      const rect = node.getBoundingClientRect();
      setBounds({ width: Math.max(0, rect.width), height: Math.max(0, rect.height) });
    };
    measure();
    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', measure);
      return () => window.removeEventListener('resize', measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const timer = window.setInterval(() => {
      setClock(new Date().toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }));
    }, 30000);
    return () => window.clearInterval(timer);
  }, []);

  const focus = (id: string) => {
    const z = ++topZRef.current;
    setWindows((current) => current.map((item) => (item.id === id ? { ...item, z } : item)));
  };

  const openApp = (app: DeviceTabId) => {
    if (blocked) return;
    setWindows((current) => {
      const z = ++topZRef.current;
      const existing = current.find((item) => item.app === app);
      if (existing) return current.map((item) => (item.id === existing.id ? { ...item, minimized: false, z } : item));
      const keep = exclusiveApps.has(app) ? current.filter((item) => !exclusiveApps.has(item.app)) : current;
      const slot = keep.length % 4;
      const offset = slot * 24;
      return [...keep, {
        // Id estable por aplicación: al reabrir una ventana exclusiva no se
        // remonta el panel y se conservan sus selecciones.
        id: app,
        app,
        x: 24 + offset,
        y: 20 + offset,
        width: Math.max(MIN_WINDOW_WIDTH, Math.min(760, bounds.width - 48 - offset)),
        height: Math.max(MIN_WINDOW_HEIGHT, Math.min(520, bounds.height - 48 - offset)),
        z,
        minimized: false,
        maximized: false,
      }];
    });
  };

  const toggleMaximize = (id: string) => {
    const z = ++topZRef.current;
    setWindows((current) => current.map((item) => {
      if (item.id !== id) return item;
      if (!item.maximized) {
        return {
          ...item,
          restore: { x: item.x, y: item.y, width: item.width, height: item.height },
          x: 0, y: 0, width: bounds.width, height: bounds.height, maximized: true, z,
        };
      }
      const restore = item.restore ?? { x: 24, y: 20, width: 760, height: 520 };
      return { ...item, ...restore, restore: undefined, maximized: false, z };
    }));
  };

  const setGeometry = (id: string, rect: DesktopRect) => {
    setWindows((current) => current.map((item) => (item.id === id ? { ...item, ...rect } : item)));
  };

  const handleTaskbar = (item: DesktopWindowState) => {
    if (item.minimized) {
      const z = ++topZRef.current;
      setWindows((current) => current.map((windowItem) => (windowItem.id === item.id ? { ...windowItem, minimized: false, z } : windowItem)));
    } else if (item.z === topZRef.current) {
      setWindows((current) => current.map((windowItem) => (windowItem.id === item.id ? { ...windowItem, minimized: true } : windowItem)));
    } else {
      focus(item.id);
    }
  };

  const mobile = bounds.width < 620;
  const activeWindow = [...windows].filter((item) => !item.minimized).sort((a, b) => b.z - a.z)[0];
  const visibleWindows = mobile ? (activeWindow ? [activeWindow] : []) : windows;
  const sidebarTabs = deviceTabs
    .filter((tab) => !sidebarQuery.trim() || tab.label.toLowerCase().includes(sidebarQuery.trim().toLowerCase()))
    .sort((a, b) => Number(favorites.includes(b.id)) - Number(favorites.includes(a.id)));
  const toggleFavorite = (app: DeviceTabId) => setFavorites((current) => (
    current.includes(app) ? current.filter((item) => item !== app) : [...current, app]
  ));
  const taskbarApps = [...new Set(windows.map((item) => item.app))];
  // El escritorio sigue el tema global, con colores del sistema para ambos fondos.
  const themeStyle = {
    backgroundImage: 'radial-gradient(circle at 82% 12%, color-mix(in srgb, var(--primary) 24%, transparent), transparent 46%), linear-gradient(140deg, var(--background) 0%, var(--card) 58%, var(--background) 100%)',
    gridColor: theme === 'dark' ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.07)',
  };

  return (
    <div className="relative flex h-full min-h-0 w-full flex-col overflow-hidden">
      {/* Barra superior estilo macOS: el DeviceHeader real vive aquí dentro. */}
      <header className="flex shrink-0 flex-wrap items-center gap-x-3 gap-y-1 border-b border-border bg-card/85 px-3 py-2 backdrop-blur">
        <div className="flex shrink-0 items-center gap-[6px]" aria-hidden="true">
          <span className="h-[11px] w-[11px] rounded-full bg-[#ff5f57]" />
          <span className="h-[11px] w-[11px] rounded-full bg-[#febc2e]" />
          <span className="h-[11px] w-[11px] rounded-full bg-[#28c840]" />
        </div>
        <Button variant="link" size="sm" onClick={onBack} className="shrink-0 gap-[6px] px-0 text-xs"><ArrowLeft size={14} /> Volver a dispositivos</Button>
        <span className="hidden h-6 w-px shrink-0 bg-border sm:block" />
        {header}
        {blocked && (
          <span className="shrink-0 rounded-md border border-border bg-muted/60 px-2 py-1 text-xs font-medium text-muted-foreground" title="El dispositivo lleva 2 minutos o más desconectado">
            Escritorio desactivado · ≥2 min
          </span>
        )}
        <DesktopStatusIndicators canSend={canSend} device={device} iceState={iceState} />
      </header>
      {banner && <div className="shrink-0 border-b border-border bg-card/70 px-3 py-2">{banner}</div>}

      <div className="flex min-h-0 flex-1">
        <aside
          aria-label="Aplicaciones del escritorio"
          className={cn(
            'flex shrink-0 flex-col gap-1 overflow-y-auto border-r border-border bg-card/70 p-2 transition-[width]',
            sidebarCollapsed ? 'w-[52px]' : 'w-[150px] max-[820px]:w-[112px]',
          )}
        >
          <div className="flex items-center gap-1">
            {!sidebarCollapsed && <span className="px-1 text-xs font-bold uppercase tracking-widest text-muted-foreground/75">Apps</span>}
            <Button variant="ghost" size="icon-xs" type="button" onClick={() => setSidebarCollapsed((value) => !value)}
              aria-label={sidebarCollapsed ? 'Expandir aplicaciones' : 'Contraer aplicaciones'}
              title={sidebarCollapsed ? 'Expandir' : 'Contraer'}
              className="ml-auto h-7 w-7 shrink-0 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground">
              {sidebarCollapsed ? <PanelLeftOpen size={14} /> : <PanelLeftClose size={14} />}
            </Button>
          </div>
          {!sidebarCollapsed && (
            <Label className="flex h-[30px] items-center gap-1 rounded-md border border-border bg-background/60 px-2 font-normal leading-none text-muted-foreground">
              <Search size={12} className="shrink-0" />
              <Input aria-label="Buscar aplicaciones" value={sidebarQuery} onChange={(event) => setSidebarQuery(event.target.value)} placeholder="Buscar" className="h-full min-w-0 border-0 bg-transparent p-0 text-xs text-foreground placeholder:text-muted-foreground" />
            </Label>
          )}
          {blocked && (
            <p className={cn(
              'rounded-md border border-dashed border-border bg-muted/40 px-2 py-1.5 text-[11px] leading-tight text-muted-foreground',
              sidebarCollapsed && 'sr-only',
            )}>
              Sin conexión · apps desactivadas
            </p>
          )}
          {sidebarTabs.map((tab) => {
            const Icon = tab.icon;
            const opened = windows.some((item) => item.app === tab.id && !item.minimized);
            const favorite = favorites.includes(tab.id);
            return (
              <div key={tab.id} className={cn('flex items-center gap-1 rounded-lg', opened && 'bg-[color-mix(in_srgb,var(--primary)_14%,transparent)]')}>
                <Button
                  variant="ghost"
                  type="button"
                  title={blocked ? 'Dispositivo desconectado (2 min o más)' : `Abrir ${tab.label}`}
                  aria-label={`Abrir ${tab.label}`}
                  aria-disabled={blocked}
                  disabled={blocked}
                  onClick={() => openApp(tab.id)}
                  className={cn(
                    'flex h-auto min-h-[38px] min-w-0 flex-1 justify-start gap-2 whitespace-normal rounded-lg px-2 text-left text-sm font-normal text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:cursor-not-allowed disabled:opacity-40 disabled:grayscale disabled:hover:bg-transparent',
                    sidebarCollapsed && 'justify-center px-0',
                    opened && 'font-semibold text-[color:var(--primary)]',
                  )}
                >
                  <Icon size={17} strokeWidth={1.8} className="shrink-0" />
                  {!sidebarCollapsed && <span className={cn('truncate', blocked && 'line-through decoration-muted-foreground/60')}>{tab.label}</span>}
                </Button>
                {!sidebarCollapsed && (
                  <Button variant="ghost" size="icon-xs" type="button" aria-label={favorite ? `Quitar ${tab.label} de favoritos` : `Marcar ${tab.label} como favorito`}
                    title="Favorito" disabled={blocked} onClick={() => toggleFavorite(tab.id)}
                    className={cn('h-7 w-6 shrink-0 rounded text-muted-foreground hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40', favorite && 'text-[color:var(--chart-4)]')}>
                    <Star size={12} fill={favorite ? 'currentColor' : 'none'} />
                  </Button>
                )}
              </div>
            );
          })}
          {sidebarTabs.length === 0 && !sidebarCollapsed && <p className="px-2 py-3 text-xs text-muted-foreground">Sin aplicaciones coincidentes.</p>}
          <div className="mt-auto flex items-center gap-2 border-t border-border px-2 pt-3 text-xs text-muted-foreground">
            <i className={cn('h-[6px] w-[6px] shrink-0 rounded-full', device.online ? 'bg-[color:var(--primary)]' : 'bg-muted-foreground')} />
            {!sidebarCollapsed && <span className="truncate">Escritorio · {title}</span>}
          </div>
        </aside>

        {/* Único área donde pueden vivir las ventanas: queda limitada por la
            cabecera, la sidebar y la barra de tareas. */}
        <div ref={workspaceRef} className="relative min-w-0 flex-1 overflow-hidden bg-card/40">
          <div className="pointer-events-none absolute inset-0" style={{ backgroundImage: themeStyle.backgroundImage }} />
          <div
            className="pointer-events-none absolute inset-0 opacity-30"
            style={{
              backgroundImage: `linear-gradient(${themeStyle.gridColor} 1px, transparent 1px), linear-gradient(90deg, ${themeStyle.gridColor} 1px, transparent 1px)`,
              backgroundSize: '32px 32px',
            }}
          />
          {snapPreview && (
            <div className="pointer-events-none absolute z-[9000] rounded-xl border-2 border-[color:var(--primary)] bg-[color-mix(in_srgb,var(--primary)_16%,transparent)]"
              style={{ left: snapPreview.x, top: snapPreview.y, width: snapPreview.width, height: snapPreview.height }} />
          )}
          {mobile && <p className="pointer-events-none absolute left-2 top-2 z-[9000] rounded-md bg-card/80 px-2 py-1 text-[11px] text-muted-foreground">Modo móvil: una aplicación a la vez</p>}

          {blocked ? (
            <div className="absolute inset-0 grid overflow-auto p-3">
              <OfflinePanel device={device} onBack={onBack} onRefresh={onRefreshPresence} />
            </div>
          ) : visibleWindows.map((item) => {
            const tab = deviceTabs.find((candidate) => candidate.id === item.app);
            if (!tab) return null;
            return (
              <DesktopWindow
                key={item.id}
                windowState={mobile ? { ...item, x: 0, y: 0, width: bounds.width, height: bounds.height, maximized: true } : item}
                tab={tab}
                subtitle={subtitle}
                bounds={bounds}
                onFocus={() => focus(item.id)}
                onMinimize={() => setWindows((current) => current.map((windowItem) => (windowItem.id === item.id ? { ...windowItem, minimized: true } : windowItem)))}
                onClose={() => setWindows((current) => current.filter((windowItem) => windowItem.id !== item.id))}
                onToggleMaximize={() => toggleMaximize(item.id)}
                onGeometry={(rect) => setGeometry(item.id, rect)}
                onSnapPreview={setSnapPreview}
              >
                <DeviceTabContent
                  tab={item.app}
                  device={device}
                  settings={settings}
                  updateSettings={updateSettings}
                  sessions={sessions}
                  onCommand={onCommand}
                  canSend={canSend}
                  blocked={blocked}
                  onBack={onBack}
                  onRefresh={onRefreshPresence}
                  deviceId={deviceId}
                />
              </DesktopWindow>
            );
          })}
        </div>
      </div>

      {/* Barra de tareas, siempre abajo y fuera del área de ventanas. */}
      <footer className="flex h-[54px] shrink-0 items-center gap-2 border-t border-border bg-card/90 px-3 backdrop-blur">
        <Button
          variant="outline"
          type="button"
          disabled={blocked}
          title={blocked ? 'Dispositivo desconectado (2 min o más)' : undefined}
          onClick={() => openApp('overview')}
          className="h-9 items-center gap-2 rounded-lg border-border bg-background/60 px-3 text-sm font-semibold text-foreground hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-background/60"
        >
          <Home size={15} className="text-[color:var(--primary)]" /> Inicio
        </Button>
        <div className="flex min-w-0 flex-1 items-center gap-2 overflow-x-auto">
          {taskbarApps.map((app) => {
            const tab = deviceTabs.find((candidate) => candidate.id === app);
            if (!tab) return null;
            const Icon = tab.icon;
            const items = windows.filter((item) => item.app === app);
            const active = items.some((item) => !item.minimized && item.z === topZRef.current);
            return (
              <Button
                key={app}
                variant="outline"
                type="button"
                disabled={blocked}
                title={blocked ? 'Dispositivo desconectado (2 min o más)' : `${tab.label} · ${items.length} ventana(s) · ${items.some((item) => item.maximized) ? 'maximizada' : `${Math.round(items[0]?.width || 0)}×${Math.round(items[0]?.height || 0)}`}`}
                aria-label={`${tab.label}: ${items.length} ventana(s)`}
                onClick={() => handleTaskbar([...items].sort((a, b) => b.z - a.z)[0])}
                className={cn(
                  'h-9 shrink-0 items-center gap-2 rounded-lg px-3 text-sm disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent',
                  active
                    ? 'border-[color:var(--primary)] bg-[color-mix(in_srgb,var(--primary)_18%,transparent)] text-foreground'
                    : 'border-border bg-background/50 text-muted-foreground hover:bg-muted',
                )}
              >
                <Icon size={14} /> {tab.label}
                {items.length > 1 && <span className="rounded bg-muted px-1 text-[10px] text-muted-foreground">{items.length}</span>}
                {active && <span className="h-[6px] w-[6px] rounded-full bg-[color:var(--primary)]" aria-hidden="true" />}
              </Button>
            );
          })}
        </div>
        <span className="shrink-0 font-mono text-sm text-muted-foreground">{clock}</span>
      </footer>
    </div>
  );
}
