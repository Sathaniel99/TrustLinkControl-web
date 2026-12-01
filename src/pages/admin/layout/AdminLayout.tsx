import { Activity, ArrowLeft, Database, Download, FileClock, LayoutDashboard, LogOut, MonitorSmartphone, ShieldCheck, SlidersHorizontal, Users } from 'lucide-react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth';
import { DASHBOARD_SECTION_PATHS, ROUTES } from '@/app/route-paths';

const secondaryButtonClass = 'min-h-[33px] rounded-lg border-border bg-card px-[13px] text-sm font-medium text-foreground shadow-none hover:bg-muted';

const tabs = [
  { to: '/admin', label: 'Resumen', icon: LayoutDashboard, end: true },
  { to: '/admin/users', label: 'Usuarios', icon: Users },
  { to: '/admin/devices', label: 'Dispositivos', icon: MonitorSmartphone },
  { to: '/admin/sessions', label: 'Sesiones', icon: Activity },
  { to: '/admin/audit', label: 'Auditoría', icon: FileClock },
  { to: '/admin/config', label: 'Configuración', icon: SlidersHorizontal },
  { to: '/admin/database', label: 'Base de datos', icon: Database },
];

export default function AdminLayout() {
  const navigate = useNavigate();
  const { user, logout } = useAuthStore();

  return (
    <div className="min-h-svh bg-background">
      <div className="mx-auto flex w-full max-w-[1400px] flex-col gap-5 px-4 py-6 max-[560px]:px-3">
        <div className="flex flex-col items-start justify-between gap-3 max-[560px]:gap-3 sm:flex-row sm:items-end sm:gap-5">
          <div className="min-w-0">
            <BrandLogo className="mb-3 h-7" />
            <p className="mb-[7px] text-sm font-bold uppercase tracking-widest text-muted-foreground">ADMINISTRACIÓN</p>
            <h2 className="text-3xl font-semibold leading-tight tracking-tight text-foreground">Panel del servidor</h2>
            <p className="mt-[7px] text-sm leading-relaxed text-muted-foreground">Gestión de cuentas, dispositivos, sesiones y estado del servicio.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" className={secondaryButtonClass} onClick={() => navigate(DASHBOARD_SECTION_PATHS.overview)}>
              <ArrowLeft size={15} /> Volver al panel
            </Button>
            <Button variant="outline" className={secondaryButtonClass} onClick={() => { logout(); navigate(ROUTES.login); }}>
              <LogOut size={15} /> Cerrar sesión
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-[6px] rounded-[11px] border border-border bg-card p-2">
          {tabs.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) => cn(
                'inline-flex min-h-[37px] items-center gap-2 rounded-lg px-3 text-sm font-medium text-muted-foreground no-underline transition-colors hover:bg-muted hover:text-foreground',
                isActive && 'bg-[color-mix(in_srgb,var(--primary)_14%,transparent)] font-semibold text-[color:var(--primary)] hover:bg-[color-mix(in_srgb,var(--primary)_20%,transparent)]'
              )}
            >
              <Icon size={16} strokeWidth={1.8} /> {label}
            </NavLink>
          ))}
          <span className="ml-auto hidden items-center gap-[6px] px-3 text-sm text-muted-foreground sm:flex">
            <ShieldCheck size={15} /> {user?.email || 'Administrador'}
          </span>
        </div>

        <Outlet />
      </div>
      <footer className="mx-auto flex w-full max-w-[1400px] flex-wrap items-center gap-4 px-4 pb-6 text-sm text-muted-foreground max-[560px]:px-3">
        <span className="inline-flex items-center gap-[6px]">TrustLink Control · administración</span>
        <a href="/api/download/apk" download="androidaccessgame.apk" className="inline-flex border border-border py-2 px-3 rounded hover:bg-gray-600/15 transition-all items-center gap-[6px] text-muted-foreground hover:text-foreground">
          <Download size={14} /> Descargar APK
        </a>
      </footer>
    </div>
  );
}
