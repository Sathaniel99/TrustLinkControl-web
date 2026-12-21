import { createContext, useCallback, useContext, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Outlet, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Bell, Moon, Sun, X } from 'lucide-react';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import api from '@/services/http/client';
import { API_ENDPOINTS, getAdminAccessSessionIdFromLocation } from '@/lib/endpoints';
import { formatRelativeTime } from '@/lib/format';
import { cn } from '@/lib/utils';
import { deviceSocket } from '@/services/realtime/deviceSocket';
import { useDeviceStore, type Device } from '@/store/devices';
import { useFamilyStore } from '@/store/family';
import { useThemeStore } from '@/store/theme';
import { DeviceSelector } from '@/components/dashboard/DeviceSelector';
import { routeToSection, sectionDetails } from '@/components/dashboard/dashboard-types';
import { DashboardSidebar } from '@/pages/dashboard/layout/DashboardSidebar';
import { PairingDialog } from '@/pages/dashboard/layout/PairingDialog';
import { DashboardUserMenu } from '@/components/dashboard/dahsboard-usermenu';

type DashboardUI = { openPairing: () => void };
const DashboardContext = createContext<DashboardUI>({ openPairing: () => undefined });

// eslint-disable-next-line react-refresh/only-export-components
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
  const ensureDeviceData = useFamilyStore((state) => state.ensureDeviceData);
  const requestsByDevice = useFamilyStore((state) => state.requestsByDevice);
  const resolveRequest = useFamilyStore((state) => state.resolveRequest);
  const theme = useThemeStore((state) => state.theme);
  const toggleTheme = useThemeStore((state) => state.toggleTheme);
  const location = useLocation();
  const navigate = useNavigate();
  const params = useParams<{ id?: string }>();
  const accessSessionId = routeToSection(location.pathname) === 'device'
    ? getAdminAccessSessionIdFromLocation(location.search)
    : null;
  const isDeviceDesktop = routeToSection(location.pathname) === 'device';

  const openPairing = useCallback(() => setPairingOpen(true), []);
  const dashboardUI = useMemo<DashboardUI>(() => ({ openPairing }), [openPairing]);
  const active = routeToSection(location.pathname);
  const details = sectionDetails[active];
  const currentDevice = devices.find((device) => location.pathname === `/dashboard/device/${device.id}`);
  const title = active === 'device' && currentDevice ? currentDevice.name || currentDevice.model || 'Dispositivo' : details.title;
  const pendingRequests = useMemo(
    () => Object.values(requestsByDevice).flat().filter((request) => request.status === 'pending').slice(0, 3),
    [requestsByDevice]
  );

  useEffect(() => {
    /**
     * En una sesión de administrador el dispositivo abierto no pertenece a la
     * lista del admin (`/api/devices`). Si se reemplaza el store sin incluirlo,
     * `Device` se queda sin dispositivo y desmonta el escritorio: la cámara y
     * el explorador se reiniciaban en cada heartbeat (30 s). Se conserva el
     * dispositivo cacheado y se vuelve a añadir antes de publicar la lista.
     */
    const load = async () => {
      try {
        const response = await api.get<{ devices: Device[] }>(API_ENDPOINTS.devices.list);
        const list = response.data.devices || [];
        if (accessSessionId && params.id && !list.some((device) => device.id === params.id)) {
          const cached = useDeviceStore.getState().devices.find((device) => device.id === params.id);
          if (cached) {
            list.unshift(cached);
          } else {
            try {
              const detail = await api.get<{ device: Device }>(
                API_ENDPOINTS.devices.detail(params.id, accessSessionId)
              );
              if (detail.data.device) list.unshift(detail.data.device);
            } catch {
              // Sin el dispositivo abierto, no se reemplaza el store: hacerlo
              // desmontaría el escritorio y reiniciaría cámara/explorador.
              return;
            }
          }
        }
        setDevices(list);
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
  }, [setDevices, accessSessionId, params.id]);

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
          'flex min-w-0 flex-1 bg-background text-foreground',
          isDeviceDesktop ? 'h-svh overflow-hidden' : 'min-h-svh'
        )}>
          <DashboardSidebar deviceCount={devices.length} />

          <div className="flex min-w-0 flex-1 flex-col">
            <header
              data-dashboard-header
              className="sticky top-0 z-20 flex min-h-17.5 items-center justify-between gap-5 border-b border-border bg-sidebar px-9.5 max-[1120px]:px-6.25 max-[820px]:min-h-16 max-[820px]:px-5 max-[560px]:flex-wrap max-[560px]:gap-[9px] max-[560px]:px-[13px] max-[560px]:py-2"
            >
              <SidebarTrigger
                aria-label={sidebarCollapsed ? 'Expandir menú lateral' : 'Contraer menú lateral'}
                title={sidebarCollapsed ? 'Expandir menú lateral' : 'Contraer menú lateral'}
                className="grid h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground max-[560px]:shrink-0"
              />
              <div className="flex min-w-0 flex-1 flex-col gap-1 max-[560px]:order-[-1] max-[560px]:w-full">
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
                      <i className="absolute right-[7px] top-[7px] h-[6px] w-[6px] rounded-full border border-background bg-[#f6c86a]" />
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

                <DashboardUserMenu />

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
              <h1 className="sr-only">{title}</h1>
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
