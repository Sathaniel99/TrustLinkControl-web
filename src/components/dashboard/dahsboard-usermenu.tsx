import { HelpCircle, LayoutDashboard, LogOut, Settings2, Shield, User } from "lucide-react";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "../ui/dropdown-menu";
import { useNavigate } from "react-router-dom";
import { useAuthStore } from "@/store/auth";
import { ADMIN_ROUTES, DASHBOARD_SECTION_PATHS, ROUTES } from "@/app/route-paths";

export function DashboardUserMenu() {
    const navigate = useNavigate();
    const { user, logout } = useAuthStore();
    const initials = (user?.display_name || user?.email || 'AD').slice(0, 2).toUpperCase();

    return (
        <DropdownMenu>
            <DropdownMenuTrigger
                aria-label="Menú de usuario"
                className="flex items-center gap-2 rounded border border-transparent hover:border-border hover:bg-muted/70 active:bg-muted/20 visited:bg-mauve-900 px-2 py-1.5 text-sm font-medium text-foreground outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
            >
                <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary/15 text-sm font-semibold text-primary">
                    {initials.toUpperCase()}
                </span>
                <span className="hidden max-w-35 truncate sm:inline">{user?.display_name || user?.email}</span>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" sideOffset={8} className="min-w-52">
                <DropdownMenuGroup>
                    <DropdownMenuLabel className="truncate">{user?.display_name || 'Nombre de perfil'}</DropdownMenuLabel>
                    <DropdownMenuLabel className="">{user?.email || 'Email'}</DropdownMenuLabel>
                </DropdownMenuGroup>
                <DropdownMenuSeparator />

                {[
                    {
                        label: "Ir al panel",
                        icon: <LayoutDashboard className="size-4" />,
                        url: DASHBOARD_SECTION_PATHS.overview

                    },
                    ...(user?.role === 'admin' ? [{
                        label: "Acceso a dispositivos (admin)",
                        icon: <Shield className="size-4" />,
                        url: ADMIN_ROUTES.adminDevices,
                    }] : []),
                    {
                        label: "Perfil",
                        icon: <User className="size-4" />,
                        url: DASHBOARD_SECTION_PATHS.profile

                    },
                    {
                        label: "Configuración",
                        icon: <Settings2 className="size-4" />,
                        url: DASHBOARD_SECTION_PATHS.web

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

                <DropdownMenuItem className={"cursor-pointer transition-all rounded-md"} variant="destructive" onClick={() => { logout(); navigate(ROUTES.login); }}>
                    <LogOut className="size-4" /> Cerrar sesión
                </DropdownMenuItem>

            </DropdownMenuContent>
        </DropdownMenu>
    )
}