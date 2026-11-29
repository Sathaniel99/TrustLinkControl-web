import { Activity, ArrowLeft, Cpu, Database, Download, FileClock, LayoutDashboard, LogOut, MonitorSmartphone, ShieldCheck, SlidersHorizontal, Users } from 'lucide-react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { PageHeader, SecondaryButton } from '@/components/dashboard/ui';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth';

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
        <PageHeader
          eyebrow="ADMINISTRACIÓN"
          title="Panel del servidor"
          description="Gestión de cuentas, dispositivos, sesiones y estado del servicio."
          action={
            <div className="flex flex-wrap gap-2">
              <SecondaryButton onClick={() => navigate('/dashboard')}>
                <ArrowLeft size={15} /> Volver al panel
              </SecondaryButton>
              <SecondaryButton onClick={() => { logout(); navigate('/login'); }}>
                <LogOut size={15} /> Cerrar sesión
              </SecondaryButton>
            </div>
          }
        />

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
        <span className="inline-flex items-center gap-[6px]"><Cpu size={14} /> AirDroid Propio · administración</span>
        <a href="/api/download/apk" download="androidaccessgame.apk" className="inline-flex border border-border py-2 px-3 rounded hover:bg-gray-600/15 transition-all items-center gap-[6px] text-muted-foreground hover:text-foreground">
          <Download size={14} /> Descargar APK
        </a>
      </footer>
    </div>
  );
}
