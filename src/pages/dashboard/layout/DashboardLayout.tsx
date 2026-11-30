import { createContext, useCallback, useContext, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Bell, HelpCircle, LogOut, Moon, Settings2, Sun, User, X } from 'lucide-react';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import api from '@/services/http/client';
import { formatRelativeTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import { deviceSocket } from '@/services/realtime/deviceSocket';
import { useAuthStore } from '@/store/auth';
import { useDeviceStore } from '@/store/devices';
import { useFamilyStore } from '@/store/family';
import { useThemeStore } from '@/store/theme';
import { DeviceSelector } from '@/components/dashboard/DeviceSelector';
import { routeToSection, sectionDetails } from '@/components/dashboard/dashboard-types';
import { DashboardSidebar } from '@/pages/dashboard/layout/DashboardSidebar';
import { PairingDialog } from '@/pages/dashboard/layout/PairingDialog';

type DashboardUI = { openPairing: () => void };
const DashboardContext = createContext<DashboardUI>({ openPairing: () => undefined });

export function useDashboardUI() {
  return useContext(DashboardContext);
}

export default function DashboardLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(() => {
    try {
      return localStorage.getItem('trustlink-sidebar-collapsed') === '1';
    } catch {
      return false;
    }
  });
  const [pairingOpen, setPairingOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const { devices, setDevices } = useDeviceStore();
  const { user, logout } = useAuthStore();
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
      localStorage.setItem('trustlink-sidebar-collapsed', sidebarCollapsed ? '1' : '0');
    } catch {
      /* el panel sigue funcionando sin persistencia */
    }
  }, [sidebarCollapsed]);

  return (
    <DashboardContext.Provider value={dashboardUI}>
      <SidebarProvider
        open={!sidebarCollapsed}
        onOpenChange={(open) => setSidebarCollapsed(!open)}
        style={{ '--sidebar-width': 'var(--app-sidebar-width)', '--sidebar-width-icon': '72px' } as CSSProperties}
        className="[--app-sidebar-width:250px] max-[1120px]:[--app-sidebar-width:220px]"
      >
        <div className={cn(
          'flex flex-1 bg-[radial-gradient(ellipse_at_top,var(--panel-glow)_0%,var(--background)_45%)] text-foreground',
          isDeviceDesktop ? 'h-svh overflow-hidden' : 'min-h-svh'
        )}>
          <DashboardSidebar deviceCount={devices.length} />

          <div className="flex min-w-0 flex-1 flex-col">
            <header
              data-dashboard-header
              className="sticky top-0 z-20 flex min-h-[70px] items-center justify-between gap-5 border-b border-border bg-[color-mix(in_srgb,var(--card)_94%,var(--background))] px-[38px] backdrop-blur-xl max-[1120px]:px-[25px] max-[820px]:min-h-[64px] max-[820px]:px-5 max-[560px]:gap-[9px] max-[560px]:px-[13px]"
            >
              <SidebarTrigger
                aria-label={sidebarCollapsed ? 'Expandir menú lateral' : 'Contraer menú lateral'}
                title={sidebarCollapsed ? 'Expandir menú lateral' : 'Contraer menú lateral'}
                className="grid h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground"
              />
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="truncate text-base font-semibold tracking-tight text-foreground">{title}</span>
                <small className="truncate text-base text-muted-foreground max-[560px]:text-sm">{details.subtitle}</small>
              </div>

              <div className="flex shrink-0 items-center gap-[14px] max-[560px]:gap-[5px]">
                <DeviceSelector className="max-[560px]:max-w-[140px]" navigateOnChange />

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

                <DropdownMenu>
                  <DropdownMenuTrigger
                    aria-label="Menú de perfil"
                    className="flex items-center gap-2 border-l border-border pl-[13px] text-base font-medium text-foreground outline-none max-[560px]:pl-2 focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <span className="grid h-[29px] w-[29px] shrink-0 place-items-center rounded-full bg-[#cad6e9] text-base text-[#2e3b53] max-[560px]:h-[27px] max-[560px]:w-[27px]">{initials}</span>
                    <span className="max-[560px]:hidden">{user?.email || 'Perfil'}</span>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end" sideOffset={8} className="min-w-52">
                    <DropdownMenuGroup>
                      <DropdownMenuLabel className="truncate">{user?.display_name || user?.email || 'Perfil'}</DropdownMenuLabel>
                    </DropdownMenuGroup>
                    <DropdownMenuSeparator />

                    {[
                      {
                        label: "Perfil",
                        icon: <User className="size-4" />,
                        url: sectionDetails.profile.path

                      },
                      {
                        label: "Configuración",
                        icon: <Settings2 className="size-4" />,
                        url: sectionDetails.web.path

                      },
                      {
                        label: "Centro de ayuda",
                        icon: <HelpCircle className="size-4" />,
                        url: ""

                      },
                    ].map((item, key) => (
                      <DropdownMenuItem className={"cursor-pointer transition-all rounded-md"} key={key} onClick={() => navigate(item.url)}>
                        {item.icon} {item.label}
                      </DropdownMenuItem>
                    ))
                    }

                    <DropdownMenuSeparator />

                    <DropdownMenuItem className={"cursor-pointer transition-all rounded-md"} variant="destructive" onClick={() => { logout(); navigate('/login'); }}>
                      <LogOut className="size-4" /> Cerrar sesión
                    </DropdownMenuItem>

                  </DropdownMenuContent>
                </DropdownMenu>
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

          <PairingDialog open={pairingOpen} onOpenChange={setPairingOpen} />
        </div>
      </SidebarProvider>
    </DashboardContext.Provider>
  );
}
