import { Activity, ArrowLeft, Database, Download, FileClock, LayoutDashboard, LogOut, MonitorSmartphone, Moon, ShieldCheck, SlidersHorizontal, Sun, Users } from 'lucide-react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { BrandLogo } from '@/components/brand/BrandLogo';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store/auth';
import { useThemeStore } from '@/store/theme';
import { DASHBOARD_SECTION_PATHS, ROUTES } from '@/app/route-paths';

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
  const { theme, toggleTheme } = useThemeStore();
  const initial = (user?.display_name || user?.email || 'A').slice(0, 1).toUpperCase();

  return (
    <div className="admin-app min-h-svh bg-background text-foreground">
      <header className="sticky top-0 z-30 border-b border-border bg-background">
        <div className="mx-auto flex w-full max-w-[1600px] items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex size-9 items-center justify-center text-primary">
              <ShieldCheck className="size-5" />
            </span>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <BrandLogo className="h-6 w-auto text-foreground [&_.brand-wordmark]:hidden sm:[&_.brand-wordmark]:inline" />
                <span className="hidden text-sm font-semibold tracking-tight text-foreground sm:inline">Admin</span>
              </div>
              <p className="text-xs text-muted-foreground">Consola de administración</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              onClick={toggleTheme}
              aria-label={theme === 'dark' ? 'Usar tema claro' : 'Usar tema oscuro'}
              title={theme === 'dark' ? 'Usar tema claro' : 'Usar tema oscuro'}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </Button>
            <div className="hidden items-center gap-2 rounded-md border border-border bg-card px-2.5 py-1.5 md:flex">
              <div className="grid size-7 place-items-center rounded-full bg-muted text-[11px] font-semibold text-foreground">{initial}</div>
              <div className="max-w-55">
                <p className="truncate text-xs font-medium text-foreground">{user?.display_name || 'Administrador'}</p>
                <p className="truncate text-[11px] text-muted-foreground">{user?.email || 'Sin correo'}</p>
              </div>
            </div>

            <Button variant="outline" size="sm" className="gap-2" onClick={() => navigate(DASHBOARD_SECTION_PATHS.overview)}>
              <ArrowLeft className="size-4" /> <span className="hidden sm:inline">Panel</span>
            </Button>
            <Button variant="outline" size="sm" className="gap-2" onClick={() => { logout(); navigate(ROUTES.login); }}>
              <LogOut className="size-4" /> <span className="hidden sm:inline">Salir</span>
            </Button>
          </div>
        </div>

        <div className="mx-auto w-full max-w-[1600px] px-4 sm:px-6">
          <nav className="flex gap-1 overflow-x-auto pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <NavLink
                  key={tab.to}
                  to={tab.to}
                  end={tab.end}
                  className={({ isActive }) =>
                    cn(
                      'inline-flex shrink-0 items-center gap-2 rounded-md rounded-b-none px-3 py-2 text-sm font-medium transition-colors',
                      isActive
                        ? 'bg-secondary text-foreground shadow-[inset_0_-2px_0_0_var(--primary)]'
                        : 'text-muted-foreground hover:bg-muted hover:text-foreground',
                    )
                  }
                >
                  <Icon className="size-4" />
                  {tab.label}
                </NavLink>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-[1600px] flex-col gap-6 px-4 py-6 sm:px-6">
        <h1 className="sr-only">Panel de administración</h1>
        <Outlet />
      </main>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background/95 px-4 py-3 backdrop-blur sm:hidden">
        <a
          href={user?.role === 'admin' ? '/api/download/apk-admin' : '/api/download/apk'}
          className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-md bg-primary px-4 text-sm font-medium text-primary-foreground"
        >
          <Download className="size-4" />
          Descargar APK
        </a>
      </div>
      <div className="h-16 sm:hidden" />
    </div>
  );
}
