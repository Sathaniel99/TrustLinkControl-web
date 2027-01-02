import { useState } from "react";
import { HelpCircle, LayoutDashboard, LogOut, RefreshCw, Settings2, Shield, Smartphone, User } from "lucide-react";
import { Link, useNavigate } from "react-router-dom";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { notify } from "@/lib/notifications";
import { ADMIN_ROUTES, DASHBOARD_SECTION_PATHS } from "@/app/route-paths";
import { env } from "@/config/env";
import { API_ENDPOINTS } from "@/lib/endpoints";
import { terminateSession } from "@/services/auth/session";
import { sessionKeepAlive } from "@/services/auth/keepAlive";
import { useAuthStore } from "@/store/auth";
import { Field } from "../ui/field";

export function DashboardUserMenu() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const [renewing, setRenewing] = useState(false);
  const initials = (user?.display_name || user?.email || 'AD').slice(0, 2).toUpperCase();

  /**
   * Abre la APK oculta desde el navegador. En el propio móvil Android usa el
   * esquema trustlink://open; en el PC abre la página /openkids del servidor
   * para que el enlace se pueda llevar al teléfono del menor.
   */
  const openApkInBrowser = () => {
    const base = (env.apiBase || window.location.origin).replace(/\/$/, '');
    const launchUrl = `${base}${API_ENDPOINTS.publicLinks.openKids}`;

    if (/Android/i.test(navigator.userAgent)) {
      window.location.href = API_ENDPOINTS.publicLinks.openApkScheme;
      notify.info('Abriendo TrustLink', 'Si no se abre, usa el enlace /openkids o el código *#*#247543#*#*.');
      return;
    }

    void navigator.clipboard?.writeText(launchUrl).catch(() => undefined);
    window.open(launchUrl, '_blank', 'noopener,noreferrer');
    notify.info('Enlace para abrir la APK', 'Ábrelo en el navegador del teléfono del menor. También se copió al portapapeles.');
  };

  const menuItems = [
    { label: 'Ir al panel', icon: LayoutDashboard, to: DASHBOARD_SECTION_PATHS.overview },
    ...(user?.role === 'admin'
      ? [{ label: 'Acceso a dispositivos (admin)', icon: Shield, to: ADMIN_ROUTES.admin }]
      : []),
    { label: 'Perfil', icon: User, to: DASHBOARD_SECTION_PATHS.profile },
    { label: 'Configuración', icon: Settings2, to: DASHBOARD_SECTION_PATHS.web },
  ];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Menú de usuario"
        render={
          <Button
            variant="ghost"
            className="h-auto gap-2 rounded border border-transparent px-2 py-1.5 font-medium hover:border-border hover:bg-muted/70"
          />
        }
      >
        <Avatar className="size-8">
          <AvatarFallback className="bg-primary/15 text-sm font-semibold text-foreground">
            {initials.toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <span className="hidden max-w-35 truncate min-[1121px]:inline">{user?.display_name || user?.email}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-52">
        <DropdownMenuGroup className={"flex gap-2"}>
          <Avatar className="size-8">
            <AvatarFallback className="bg-primary/15 text-sm font-semibold text-foreground">
              {initials.toUpperCase()}
            </AvatarFallback>
          </Avatar>
          <Field className="flex-col flex-1 gap-0 pe-9">
            <DropdownMenuLabel className="p-0 w-full text-start truncate text-[15px] m-0 text-accent-foreground font-bold">{user?.display_name || 'Nombre de perfil'}</DropdownMenuLabel>
            <DropdownMenuLabel className="p-0 w-full text-start font-normal text-muted-foreground m-0">
              {user?.email || 'Email'}
            </DropdownMenuLabel>
          </Field>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />

        {menuItems.map(({ label, icon: Icon, to }) => (
          <DropdownMenuItem
            key={to}
            className="cursor-pointer rounded-md transition-all"
            render={<Link to={to} />}
            nativeButton={false}
          >
            <Icon className="size-4" /> {label}
          </DropdownMenuItem>
        ))}
        <DropdownMenuItem
          className="cursor-pointer rounded-md transition-all"
          onClick={() => navigate(DASHBOARD_SECTION_PATHS.web)}
        >
          <HelpCircle className="size-4" /> Centro de ayuda
        </DropdownMenuItem>
        <DropdownMenuItem className="cursor-pointer rounded-md transition-all" onClick={openApkInBrowser}>
          <Smartphone className="size-4" /> Abrir APK en el móvil
        </DropdownMenuItem>
        <DropdownMenuSeparator />

        <DropdownMenuItem
          className="cursor-pointer rounded-md transition-all"
          disabled={renewing}
          onClick={() => {
            setRenewing(true);
            void sessionKeepAlive().finally(() => setRenewing(false));
          }}
        >
          <RefreshCw className={`size-4 ${renewing ? 'animate-spin' : ''}`} />
          {renewing ? 'Verificando sesión…' : 'Renovar sesión'}
        </DropdownMenuItem>
        <DropdownMenuItem
          className="cursor-pointer rounded-md transition-all"
          variant="destructive"
          onClick={() => void terminateSession({ reason: 'logout' })}
        >
          <LogOut className="size-4" /> Cerrar sesión
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
