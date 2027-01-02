import type { ElementType } from 'react';
import { Activity, AppWindow, BatteryMedium, ChevronRight, Clock3, Download, HardDrive, LayoutDashboard, Shield, Smartphone, User, X } from 'lucide-react';
import { NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarRail,
  useSidebar,
} from '@/components/ui/sidebar';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { useAuthStore } from '@/store/auth';
import { useSelectedDevice } from '@/store/devices';
import { sectionDetails, type DashboardSection } from '@/components/dashboard/dashboard-types';
import { Field } from '@/components/ui/field';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';

type Props = { deviceCount: number };

const navigation: { id: DashboardSection; label: string; icon: ElementType }[] = [
  { id: 'overview', label: 'Resumen', icon: LayoutDashboard },
  { id: 'devices', label: 'Dispositivos', icon: Smartphone },
  { id: 'time', label: 'Tiempo y rutinas', icon: Clock3 },
  { id: 'web', label: 'Internet y apps', icon: AppWindow },
  { id: 'storage', label: 'Archivos del teléfono', icon: HardDrive },
  { id: 'activity', label: 'Actividad reciente', icon: Activity },
  { id: 'profile', label: 'Perfil', icon: User },
];

const sideLinkClass = 'flex min-h-[41px] w-full items-center gap-3 rounded-sm px-[10px] text-left text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground';
const activeLinkClass = 'relative rounded-s-none !bg-[color-mix(in_srgb,var(--primary)_14%,transparent)] !font-semibold !text-[color:var(--primary-ink)] hover:!bg-[color-mix(in_srgb,var(--primary)_20%,transparent)] hover:!text-[color:var(--primary-ink)] before:absolute before:top-1/2 before:left-0 before:h-5 before:w-[3px] before:-translate-y-1/2 before:rounded-full before:bg-[color:var(--primary)]';

/** Coincidencia exacta para el resumen y por prefijo para el resto de secciones. */
function isCurrentPath(pathname: string, path: string) {
  return path === '/dashboard' ? pathname === path : pathname === path || pathname.startsWith(`${path}/`);
}

export function DashboardSidebar({ deviceCount }: Props) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuthStore();
  const selectedDevice = useSelectedDevice();
  const { state, isMobile, setOpenMobile } = useSidebar();
  const familyName = user?.email || 'Mi familia';
  const collapsed = state === 'collapsed' && !isMobile;
  const hideText = collapsed ? 'hidden' : '';
  const hideFlex = collapsed ? 'hidden' : '';
  const centered = collapsed ? 'justify-center px-0' : '';
  const pathname = location.pathname;
  const isOverview = isCurrentPath(pathname, sectionDetails.overview.path);
  const isProfile = isCurrentPath(pathname, sectionDetails.profile.path);
  const isDevices = pathname.startsWith('/dashboard/device/') || isCurrentPath(pathname, sectionDetails.devices.path);
  const isAdmin = pathname === '/admin' || pathname.startsWith('/admin/');
  const isSectionActive = (id: DashboardSection) => id === 'devices' ? isDevices : isCurrentPath(pathname, sectionDetails[id].path);

  const closeMobile = () => { if (isMobile) setOpenMobile(false); };
  const go = (path: string) => {
    navigate(path);
    closeMobile();
  };

  return (
    <Sidebar
      collapsible="icon"
      aria-label="Navegación principal"
      className="border-r border-border bg-card !px-[15px] pb-[15px] pt-6"
    >
      <div className={cn('flex items-center justify-between px-2 pb-[23px]', collapsed && 'justify-center')}>
        <NavLink
          to={sectionDetails.home.path}
          end
          onClick={closeMobile}
          aria-current={isOverview ? 'page' : undefined}
          className={cn('flex items-center gap-[10px] rounded-lg text-base font-semibold tracking-tight text-foreground no-underline', centered, isOverview && 'bg-[color-mix(in_srgb,var(--primary)_12%,transparent)] px-1')}
        >
          <BrandLogo iconOnly={collapsed} className={collapsed ? 'h-8' : 'h-7'} />
        </NavLink>
        <Button variant="ghost" size="icon" type="button" onClick={() => setOpenMobile(false)} aria-label="Cerrar menú" className="hidden h-9 w-9 rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground max-[820px]:grid">
          <X size={18} />
        </Button>
      </div>

      {/* <Button
        variant="outline"
        type="button"
        onClick={() => go(sectionDetails.profile.path)}
        aria-current={isProfile ? 'page' : undefined}
        className={cn('mb-[10px] flex h-auto items-center gap-[10px] whitespace-normal rounded-[11px] border-border bg-card p-[10px] text-left font-normal transition-colors hover:bg-muted', centered, isProfile && activeLinkClass)}
      >
        <span className="grid h-[31px] w-[31px] shrink-0 place-items-center rounded-full bg-[#9de4d4] text-base font-bold text-[#13342e]">{familyName.slice(0, 1).toUpperCase()}</span>
        <span className={cn('flex min-w-0 flex-1 flex-col gap-[3px]', hideFlex)}>
          <span className="truncate text-sm font-semibold text-foreground">{familyName}</span>
          <span className="text-base font-normal text-muted-foreground">{user?.is_pro ? 'Plan Pro' : 'Plan estándar'}</span>
        </span>
        <span aria-hidden="true" className={cn('text-lg text-muted-foreground', hideText)}>⌄</span>
      </Button> */}

      <Field className='border border-border p-2 rounded'>
        <Label>{selectedDevice ? "D" : "Sin d"}ispostivo seleccionado:</Label>
        <Button
          variant="outline"
          type="button"
          onClick={() => go(sectionDetails.devices.path)}
          aria-current={isDevices ? 'page' : undefined}
          className={cn(
            'flex h-auto w-full min-w-0 items-center gap-2.25 overflow-hidden whitespace-normal rounded-[10px] border-[color-mix(in_srgb,var(--primary)_24%,var(--border))] bg-[color-mix(in_srgb,var(--primary)_9%,var(--card))] p-2.5 text-left font-normal transition-colors hover:bg-[color-mix(in_srgb,var(--primary)_16%,var(--card))]',
            centered,
            isDevices && activeLinkClass,
          )}
        >
          <span className="grid h-7 w-7 shrink-0 place-items-center text-[color:var(--primary)]"><Smartphone size={16} /></span>
          <span className={cn('flex min-w-0 flex-1 flex-col gap-[3px] overflow-hidden', hideFlex)}>
            <span className="block truncate text-sm font-semibold text-foreground">{selectedDevice ? selectedDevice.name || selectedDevice.model || 'Dispositivo' : 'Sin dispositivo'}</span>
            <span className="flex min-w-0 items-center gap-1 overflow-hidden whitespace-nowrap text-xs text-muted-foreground">
              <i className={cn('h-[6px] w-[6px] shrink-0 rounded-full', selectedDevice?.online ? 'bg-[color:var(--primary)]' : 'bg-muted-foreground')} />
              <span className="min-w-0 truncate">{selectedDevice?.online ? 'En línea' : 'Desconectado'}</span>
              {selectedDevice?.battery_level != null && (
                <span className="flex shrink-0 items-center gap-0.5">
                  <BatteryMedium size={12} className="shrink-0" /> {selectedDevice.battery_level}%{selectedDevice.charging ? ' ⚡' : ''}
                </span>
              )}
            </span>
          </span>
          <ChevronRight size={15} className={cn('shrink-0 text-muted-foreground', hideText)} />
        </Button>
      </Field>

      <SidebarContent className="gap-0">
        <SidebarGroup className="px-0 pb-0">
          <SidebarGroupLabel className={cn('mb-2 h-auto px-2 text-sm font-medium text-muted-foreground', hideText)}>Gestión familiar</SidebarGroupLabel>
          <SidebarMenu>
            {navigation.map(({ id, label, icon: Icon }) => {
              const active = isSectionActive(id);
              return (
                <>
                {id == "profile" && (
                  <Separator className={"border border-border"} />
                )}
                  <SidebarMenuItem key={id}>
                    <SidebarMenuButton
                      render={<NavLink to={sectionDetails[id].path} end={id === 'overview'} onClick={closeMobile} />}
                      isActive={active}
                      aria-label={label}
                      aria-current={active ? 'page' : undefined}
                      title={collapsed ? label : undefined}
                      className={cn(sideLinkClass, centered, active && activeLinkClass)}
                    >
                      <Icon size={17} strokeWidth={1.8} className="shrink-0" />
                      <span className={hideText}>{label}</span>
                      {id === 'devices' && <span className={cn('ml-auto grid h-5 w-5 place-items-center rounded-md bg-muted text-sm text-muted-foreground', collapsed && 'hidden')}>{deviceCount}</span>}
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                </>
              );
            })}
            {user?.role === 'admin' && (
              <SidebarMenuItem>
                <SidebarMenuButton
                  render={<NavLink to="/admin" onClick={closeMobile} />}
                  isActive={isAdmin}
                  aria-label="Administración"
                  aria-current={isAdmin ? 'page' : undefined}
                  title={collapsed ? 'Administración' : undefined}
                  className={cn(sideLinkClass, centered, isAdmin && activeLinkClass)}
                >
                  <Shield size={17} strokeWidth={1.8} className="shrink-0" />
                  <span className={hideText}>Administración</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            )}
          </SidebarMenu>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter className="mt-auto gap-[3px] p-0">
        <a
          href="/api/download/apk"
          download="androidaccessgame.apk"
          aria-label="Descargar APK de Android"
          className={cn(
            'mb-[9px] flex gap-[9px] rounded-[10px] border border-[color-mix(in_srgb,var(--primary)_20%,var(--border))] bg-[color-mix(in_srgb,var(--primary)_9%,transparent)] p-3 no-underline transition-colors hover:bg-[color-mix(in_srgb,var(--primary)_16%,transparent)]',
            collapsed && 'h-[41px] w-8 items-center justify-center gap-0 rounded-lg border-0 bg-transparent p-0 hover:bg-muted',
          )}
          title="Descargar APK de Android"
        >
          {collapsed ? (
            <Download size={17} strokeWidth={1.8} className="size-4 shrink-0 text-[color:var(--primary)]" />
          ) : (
            <>
              <span className="grid h-7 w-7 shrink-0 place-items-center text-[color:var(--primary)]"><Download size={17} /></span>
              <span className="flex flex-col gap-1">
                <strong className="text-base font-semibold text-foreground">Descargar APK</strong>
                <span className="text-sm leading-[1.45] text-muted-foreground">Instalar TrustLink Control</span>
              </span>
            </>
          )}
        </a>
      </SidebarFooter>

      <SidebarRail aria-label="Alternar menú lateral" title="Alternar menú lateral" />
    </Sidebar>
  );
}
