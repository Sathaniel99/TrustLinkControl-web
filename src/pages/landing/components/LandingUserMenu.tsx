import { Link, useNavigate } from 'react-router-dom';
import { LayoutDashboard, LogOut, User } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuthStore } from '@/store/auth';
import { terminateSession } from '@/services/auth/session';
import { ROUTES } from '@/app/route-paths';
import { Label } from '@/components/ui/label';

export function LandingUserMenu() {
  const user = useAuthStore((state) => state.user);
  const navigate = useNavigate();

  const initial = user?.display_name?.[0] || user?.email?.[0] || 'U';

  const handleLogout = () => {
    void terminateSession({ reason: 'logout', redirect: false });
    navigate(ROUTES.home);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Menú de usuario"
        className="flex items-center gap-1 rounded border border-transparent hover:border-border hover:bg-muted/70 active:bg-muted/20 visited:bg-mauve-900 px-2 py-1.5 text-sm font-medium text-foreground outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
      >
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-primary/15 text-sm font-semibold text-foreground">
          {initial.toUpperCase()}
        </span>
        <span className="hidden max-w-35 truncate sm:inline">{user?.display_name || user?.email}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="font-normal">
            <div className="flex flex-col p-1">
              <Label className="text-sm p-0! font-medium leading-none">{user?.display_name || 'Usuario'}</Label>
              <Label className="text-xs p-0! leading-none text-muted-foreground">{user?.email}asd</Label>
            </div>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        
        <DropdownMenuItem render={<Link to="/dashboard" />} nativeButton={false}>
          <LayoutDashboard className="mr-2 h-4 w-4" />
          Ir al panel
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link to="/dashboard/profile" />} nativeButton={false}>
          <User className="mr-2 h-4 w-4" />
          Perfil
        </DropdownMenuItem>
        
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={handleLogout} className="text-destructive focus:text-destructive">
          <LogOut className="mr-2 h-4 w-4" />
          Cerrar sesión
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
