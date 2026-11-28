import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Bell, Menu, Moon, PanelLeftClose, PanelLeftOpen, Sun, X } from 'lucide-react';
import api from '@/lib/api';
import { formatRelativeTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import { deviceSocket } from '@/lib/ws';
import { useAuthStore } from '@/store/auth';
import { useDeviceStore } from '@/store/devices';
import { useFamilyStore } from '@/store/family';
import { useThemeStore } from '@/store/theme';
import { DeviceSelector } from './DeviceSelector';
import { routeToSection, sectionDetails } from './dashboard-types';
import { DashboardSidebar } from './DashboardSidebar';
import { PairingDialog } from './PairingDialog';

type DashboardUI = { openPairing: () => void };
const DashboardContext = createContext<DashboardUI>({ openPairing: () => undefined });

export function useDashboardUI() {
  return useContext(DashboardContext);
}

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('airdroid-sidebar-collapsed') === '1';
    } catch {
      return false;
    }
  });
  const [pairingOpen, setPairingOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const { devices, setDevices } = useDeviceStore();
  const { user } = useAuthStore();
  const ensureDeviceData = useFamilyStore((state) => state.ensureDeviceData);
  const requestsByDevice = useFamilyStore((state) => state.requestsByDevice);
  const resolveRequest = useFamilyStore((state) => state.resolveRequest);
  const theme = useThemeStore((state) => state.theme);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);
  const location = useLocation();
  const navigate = useNavigate();
  const isDeviceDesktop = routeToSection(location.pathname) === 'device';

  const openPairing = useCallback(() => setPairingOpen(true), []);
  const dashboardUI = useMemo<DashboardUI>(() => ({ openPairing }), [openPairing]);
  const active = routeToSection(location.pathname);
  const details = sectionDetails[active];
  const currentDevice = devices.find((device) => location.pathname === `/dashboard/device/${device.id}`);
  const title = active === 'device' && currentDevice ? currentDevice.name || currentDevice.model || 'Dispositivo' : details.title;
  const initials = (user?.display_name || user?.email || 'AD').slice(0, 2).toUpperCase();
  const pendingRequests = useMemo(
    () => Object.values(requestsByDevice).flat().filter((request) => request.status === 'pending').slice(0, 3),
    [requestsByDevice]
  );

  useEffect(() => {
    const load = async () => {
      try {
        const response = await api.get('/api/devices');
        setDevices(response.data.devices || []);
      } catch {
        /* the panel still renders with the cached devices */
      }
    };

    if (!deviceSocket.ws || deviceSocket.ws.readyState === WebSocket.CLOSED) {
      deviceSocket.reconnect = true;
      deviceSocket.connect();
    }
    void load();
    const off = deviceSocket.on((message) => { if (message.type === 'presence') void load(); });
    return () => { off(); };
  }, [setDevices]);

  useEffect(() => {
    for (const device of devices) {
      ensureDeviceData(device.id, device.name || device.model || 'Dispositivo');
    }
  }, [devices, ensureDeviceData]);

  useEffect(() => {
    try {
      localStorage.setItem('airdroid-sidebar-collapsed', sidebarCollapsed ? '1' : '0');
    } catch {
      /* el panel sigue funcionando sin persistencia */
    }
  }, [sidebarCollapsed]);

  return (
    <DashboardContext.Provider value={dashboardUI}>
      <div className={cn(
        'flex bg-[radial-gradient(ellipse_at_top,var(--panel-glow)_0%,var(--background)_45%)] text-foreground',
        isDeviceDesktop ? 'h-svh overflow-hidden' : 'min-h-svh'
      )}>
        <DashboardSidebar
          open={sidebarOpen}
          onClose={() => setSidebarOpen(false)}
          deviceCount={devices.length}
          collapsed={sidebarCollapsed}
        />

        <div className="flex min-w-0 flex-1 flex-col">
          <header className="sticky top-0 z-20 flex min-h-[70px] items-center justify-between gap-5 border-b border-border bg-[color-mix(in_srgb,var(--background)_90%,transparent)] px-[38px] backdrop-blur-xl max-[1120px]:px-[25px] max-[820px]:min-h-[64px] max-[820px]:px-5 max-[560px]:gap-[9px] max-[560px]:px-[13px]">
            <button
              type="button"
              aria-label={sidebarCollapsed ? 'Expandir menú lateral' : 'Contraer menú lateral'}
              title={sidebarCollapsed ? 'Expandir menú lateral' : 'Contraer menú lateral'}
              onClick={() => setSidebarCollapsed((value) => !value)}
              className="grid h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground max-[820px]:hidden"
            >
              {sidebarCollapsed ? <PanelLeftOpen size={19} /> : <PanelLeftClose size={19} />}
            </button>
            <button type="button" aria-label="Abrir menú" onClick={() => setSidebarOpen(true)} className="hidden h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground max-[820px]:grid">
              <Menu size={19} />
            </button>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="truncate text-base font-semibold tracking-tight text-foreground">{title}</span>
              <small className="truncate text-base text-muted-foreground max-[560px]:text-sm">{details.subtitle}</small>
            </div>

            <div className="flex shrink-0 items-center gap-[14px] max-[560px]:gap-[5px]">
              <DeviceSelector className="max-[560px]:max-w-[140px]" navigateOnChange />
              <span className="inline-flex items-center gap-[6px] rounded-md border border-border px-2 py-[5px] text-sm font-bold uppercase tracking-widest text-muted-foreground max-[820px]:hidden">
                <i className="h-[6px] w-[6px] rounded-full bg-[color:var(--primary)]" /> Panel
              </span>

              <button
                type="button"
                aria-label={theme === 'dark' ? 'Usar tema claro' : 'Usar tema oscuro'}
                title={theme === 'dark' ? 'Usar tema claro' : 'Usar tema oscuro'}
                onClick={toggleTheme}
                className="grid h-[34px] w-[34px] place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                {theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
              </button>

              <div className="relative">
                <button
                  type="button"
                  aria-label="Notificaciones"
                  aria-expanded={notificationsOpen}
                  onClick={() => setNotificationsOpen((value) => !value)}
                  className="relative grid h-[34px] w-[34px] place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  <Bell size={18} />
                  {pendingRequests.length > 0 && (
                    <i className="absolute right-[7px] top-[7px] h-[6px] w-[6px] rounded-full border border-background bg-[color:var(--chart-5)]" />
                  )}
                </button>
                {notificationsOpen && (
                  <div role="status" className="absolute right-0 top-[43px] z-10 w-[320px] rounded-xl border border-border bg-card p-[13px] shadow-2xl max-[560px]:fixed max-[560px]:right-[10px] max-[560px]:top-[60px] max-[560px]:w-[min(320px,calc(100vw-20px))]">
                    <div className="mb-2 flex items-center justify-between text-sm">
                      <strong>Notificaciones</strong>
                      <button type="button" aria-label="Cerrar" onClick={() => setNotificationsOpen(false)} className="grid h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"><X size={15} /></button>
                    </div>
                    {pendingRequests.length > 0 ? (
                      <div className="flex flex-col">
                        {pendingRequests.map((request) => (
                          <article key={request.id} className="border-t border-border py-[10px]">
                            <p className="text-base font-medium text-foreground">Solicitud en {request.site}</p>
                            <small className="mt-1 block text-sm text-muted-foreground">{formatRelativeTime(request.createdAt)}</small>
                            <div className="mt-2 flex flex-wrap gap-2">
                              <button
                                type="button"
                                onClick={() => { resolveRequest(request.deviceId, request.id, 'approved'); setNotificationsOpen(false); navigate(sectionDetails.web.path); }}
                                className="inline-flex min-h-[29px] items-center rounded-lg bg-[color:var(--primary)] px-[10px] text-sm font-medium text-primary-foreground hover:brightness-110"
                              >
                                Aprobar
                              </button>
                              <button
                                type="button"
                                onClick={() => resolveRequest(request.deviceId, request.id, 'denied')}
                                className="inline-flex min-h-[29px] items-center rounded-lg border border-border px-[10px] text-sm text-muted-foreground hover:bg-muted hover:text-foreground"
                              >
                                Rechazar
                              </button>
                            </div>
                          </article>
                        ))}
                      </div>
                    ) : (
                      <p className="border-t border-border py-[10px] text-base text-muted-foreground">No hay solicitudes pendientes. Las decisiones aparecerán aquí.</p>
                    )}
                  </div>
                )}
              </div>

              <button type="button" onClick={() => navigate(sectionDetails.profile.path)} aria-label="Ir al perfil" className="flex items-center gap-2 border-l border-border pl-[13px] text-base font-medium text-foreground max-[560px]:pl-2">
                <span className="grid h-[29px] w-[29px] shrink-0 place-items-center rounded-full bg-[#cad6e9] text-base text-[#2e3b53] max-[560px]:h-[27px] max-[560px]:w-[27px]">{initials}</span>
                <span className="max-[560px]:hidden">{user?.display_name || 'Perfil'}</span>
              </button>
            </div>
          </header>

          <main
            id="contenido-principal"
            className={cn(
              'w-full',
              isDeviceDesktop
                ? 'min-h-0 flex-1 overflow-hidden'
                : 'max-w-[1500px] self-center px-[38px] pb-[42px] pt-8 max-[1120px]:px-[25px] max-[820px]:px-5 max-[820px]:pb-[35px] max-[820px]:pt-[25px] max-[560px]:px-[13px] max-[560px]:pb-7 max-[560px]:pt-[22px]'
            )}
          >
            <div className={cn('flex flex-col gap-[19px]', isDeviceDesktop && 'h-full min-h-0 gap-0')}>
              <Outlet />
            </div>
          </main>
        </div>

        {pairingOpen && <PairingDialog onClose={() => setPairingOpen(false)} />}
      </div>
    </DashboardContext.Provider>
  );
}
