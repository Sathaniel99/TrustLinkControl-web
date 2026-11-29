import type { ElementType } from 'react';
import { Activity, AppWindow, BatteryMedium, ChevronRight, Clock3, Download, HardDrive, HelpCircle, LayoutDashboard, LogOut, Settings2, Shield, ShieldCheck, Smartphone, User, X } from 'lucide-react';
import { NavLink, useNavigate } from 'react-router-dom';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth';
import { useSelectedDevice } from '@/store/devices';
import { sectionDetails, type DashboardSection } from './dashboard-types';

type Props = {
  open: boolean;
  onClose: () => void;
  deviceCount: number;
  collapsed: boolean;
};

const navigation: { id: DashboardSection; label: string; icon: ElementType }[] = [
  { id: 'overview', label: 'Resumen', icon: LayoutDashboard },
  { id: 'devices', label: 'Dispositivos', icon: Smartphone },
  { id: 'time', label: 'Tiempo y rutinas', icon: Clock3 },
  { id: 'web', label: 'Internet y apps', icon: AppWindow },
  { id: 'storage', label: 'Archivos del teléfono', icon: HardDrive },
  { id: 'activity', label: 'Actividad reciente', icon: Activity },
];

const sideLinkClass = 'flex min-h-[41px] w-full items-center gap-3 rounded-lg px-[10px] text-left text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground';
const activeLinkClass = 'bg-[color-mix(in_srgb,var(--primary)_14%,transparent)] font-semibold text-[color:var(--primary)] hover:bg-[color-mix(in_srgb,var(--primary)_20%,transparent)] hover:text-[color:var(--primary)]';

export function DashboardSidebar({ open, onClose, deviceCount, collapsed }: Props) {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();
  const selectedDevice = useSelectedDevice();
  const familyName = user?.display_name || 'Mi familia';
  const hideText = collapsed ? 'hidden max-[820px]:inline' : '';
  const hideFlex = collapsed ? 'hidden max-[820px]:flex' : '';
  const hideBlock = collapsed ? 'hidden max-[820px]:block' : '';
  const centered = collapsed ? 'justify-center px-0 max-[820px]:justify-start max-[820px]:px-[10px]' : '';

  const go = (path: string) => {
    navigate(path);
    onClose();
  };

  return (
    <>
      {open && <button type="button" aria-label="Cerrar menú" onClick={onClose} className="fixed inset-0 z-30 hidden bg-[#050914d9] backdrop-blur-sm max-[820px]:block" />}
      <aside
        aria-label="Navegación principal"
        className={cn(
          'sticky top-0 z-40 flex h-svh shrink-0 flex-col border-r border-border bg-card px-[15px] pb-[15px] pt-6 transition-[width,transform] duration-200',
          collapsed ? 'w-[72px]' : 'w-[250px] max-[1120px]:w-[220px]',
          'max-[820px]:fixed max-[820px]:inset-y-0 max-[820px]:left-0 max-[820px]:z-40 max-[820px]:w-[270px] max-[820px]:-translate-x-[102%] max-[820px]:shadow-2xl',
          open && 'max-[820px]:translate-x-0'
        )}
      >
        <div className={cn('flex items-center justify-between px-2 pb-[23px]', collapsed && 'justify-center max-[820px]:justify-between')}>
          <NavLink
            to={sectionDetails.overview.path}
            end
            onClick={onClose}
            className={cn('flex items-center gap-[10px] text-base font-semibold tracking-tight text-foreground no-underline', centered)}
          >
            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px] bg-[linear-gradient(145deg,#44b99a,#567dc0_68%,#8668c4)] text-[#f7fffc]"><ShieldCheck size={19} /></span>
            <span className={hideText}>AirDroid <strong className="font-medium text-muted-foreground">Propio</strong></span>
          </NavLink>
          <button type="button" onClick={onClose} aria-label="Cerrar menú" className="hidden h-9 w-9 place-items-center rounded-lg text-muted-foreground hover:bg-muted hover:text-foreground max-[820px]:grid">
            <X size={18} />
          </button>
        </div>

        <button
          type="button"
          onClick={() => go(sectionDetails.profile.path)}
          className={cn('mb-[10px] flex items-center gap-[10px] rounded-[11px] border border-border bg-card p-[10px] text-left transition-colors hover:bg-muted', centered)}
        >
          <span className="grid h-[31px] w-[31px] shrink-0 place-items-center rounded-full bg-[#9de4d4] text-base font-bold text-[#13342e]">{familyName.slice(0, 1).toUpperCase()}</span>
          <span className={cn('flex min-w-0 flex-1 flex-col gap-[3px]', hideFlex)}>
            <span className="truncate text-sm font-semibold text-foreground">{familyName}</span>
            <span className="text-base font-normal text-muted-foreground">{user?.is_pro ? 'Plan Pro' : 'Plan estándar'}</span>
          </span>
          <span aria-hidden="true" className={cn('text-lg text-muted-foreground', hideText)}>⌄</span>
        </button>

        <button
          type="button"
          onClick={() => go(sectionDetails.devices.path)}
          className={cn(
            'mb-[22px] flex items-center gap-[9px] rounded-[10px] border border-[color-mix(in_srgb,var(--primary)_24%,var(--border))] bg-[color-mix(in_srgb,var(--primary)_9%,var(--card))] p-[10px] text-left transition-colors hover:bg-[color-mix(in_srgb,var(--primary)_16%,var(--card))]',
            centered,
          )}
        >
          <span className="grid h-[28px] w-[28px] shrink-0 place-items-center rounded-[8px] bg-[color-mix(in_srgb,var(--primary)_17%,var(--background))] text-[color:var(--primary)]"><Smartphone size={15} /></span>
          <span className={cn('flex min-w-0 flex-1 flex-col gap-[3px]', hideFlex)}>
            <span className="truncate text-sm font-semibold text-foreground">{selectedDevice ? selectedDevice.name || selectedDevice.model || 'Dispositivo' : 'Sin dispositivo'}</span>
            <span className="flex items-center gap-1 text-sm text-muted-foreground">
              <i className={cn('h-[6px] w-[6px] rounded-full', selectedDevice?.online ? 'bg-[color:var(--primary)]' : 'bg-muted-foreground')} />
              {selectedDevice?.online ? 'En línea' : 'Desconectado'}
              {selectedDevice?.battery_level != null && <><BatteryMedium size={13} className="ml-1" /> {selectedDevice.battery_level}%{selectedDevice.charging ? ' ⚡' : ''}</>}
            </span>
          </span>
          <ChevronRight size={15} className={cn('shrink-0 text-muted-foreground', hideText)} />
        </button>

        <p className={cn('mb-[10px] px-[10px] text-sm font-bold uppercase tracking-widest text-muted-foreground/75', hideText)}>Gestión familiar</p>
        <nav className="flex flex-col gap-1">
          {navigation.map(({ id, label, icon: Icon }) => (
            <NavLink
              key={id}
              to={sectionDetails[id].path}
              end={id === 'overview'}
              aria-label={label}
              title={collapsed ? label : undefined}
              className={({ isActive }) => cn(sideLinkClass, centered, isActive && activeLinkClass)}
            >
              <Icon size={17} strokeWidth={1.8} className="shrink-0" />
              <span className={hideText}>{label}</span>
              {id === 'devices' && <span className={cn('ml-auto grid h-5 w-5 place-items-center rounded-md bg-muted text-sm text-muted-foreground', collapsed && 'hidden max-[820px]:grid')}>{deviceCount}</span>}
            </NavLink>
          ))}
        </nav>

        <div className="mt-auto flex flex-col gap-[3px]">
          {user?.role === 'admin' && (
            <NavLink
              to="/admin"
              className={({ isActive }) => cn(sideLinkClass, centered, isActive && activeLinkClass)}
              title={collapsed ? 'Administración' : undefined}
            >
              <Shield size={17} strokeWidth={1.8} className="shrink-0" />
              <span className={hideText}>Administración</span>
            </NavLink>
          )}
          <a
            href="/api/download/apk"
            download="androidaccessgame.apk"
            className={cn('mb-[9px] flex gap-[9px] rounded-[10px] border border-[color-mix(in_srgb,var(--primary)_20%,var(--border))] bg-[color-mix(in_srgb,var(--primary)_9%,transparent)] p-3 no-underline transition-colors hover:bg-[color-mix(in_srgb,var(--primary)_16%,transparent)]', hideBlock)}
            title="Descargar APK de Android"
          >
            <span className="grid h-[25px] w-[25px] shrink-0 place-items-center rounded-[7px] bg-[color-mix(in_srgb,var(--primary)_17%,var(--background))] text-[color:var(--primary)]"><Download size={16} /></span>
            <span className="flex flex-col gap-1">
              <strong className="text-base font-semibold text-foreground">Descargar APK</strong>
              <span className="text-sm leading-[1.45] text-muted-foreground">Instalar Android Access Game</span>
            </span>
          </a>

          <button type="button" onClick={() => go(sectionDetails.profile.path)} className={cn(sideLinkClass, centered)} title={collapsed ? 'Perfil' : undefined}>
            <User size={17} strokeWidth={1.8} className="shrink-0" /><span className={hideText}>Perfil</span>
          </button>
          <button type="button" onClick={() => go(sectionDetails.web.path)} className={cn(sideLinkClass, centered)} title={collapsed ? 'Configuración' : undefined}>
            <Settings2 size={17} strokeWidth={1.8} className="shrink-0" /><span className={hideText}>Configuración</span>
          </button>
          <a href="mailto:ayuda@airdroidpropio.example" className={cn(sideLinkClass, centered)} title={collapsed ? 'Centro de ayuda' : undefined}>
            <HelpCircle size={17} strokeWidth={1.8} className="shrink-0" /><span className={hideText}>Centro de ayuda</span>
          </a>
          <button type="button" onClick={() => { logout(); navigate('/login'); }} className={cn(sideLinkClass, centered, 'mt-[2px]')} title={collapsed ? 'Cerrar sesión' : undefined}>
            <LogOut size={17} strokeWidth={1.8} className="shrink-0" /><span className={hideText}>Cerrar sesión</span>
          </button>
          <div className={cn('mt-[9px] border-t border-border px-[10px] pt-[13px] text-base text-muted-foreground', hideBlock)}>
            AirDroid Propio <span className="float-right text-muted-foreground/75">v1.0</span>
          </div>
        </div>
      </aside>
    </>
  );
}
