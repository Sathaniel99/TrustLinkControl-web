import { BrandLogo } from "@/components/brand/BrandLogo";
import { DashboardUserMenu } from "@/components/dashboard/dahsboard-usermenu";
import { ThemeToggle } from "@/components/theme-toggle";
import { Button } from "@/components/ui/button";
import { useAuthStore } from "@/store/auth";
import { Link } from 'react-router-dom';
import { useThemeStore } from "@/store/theme";
import { ScrollSpyLink, ScrollSpyNav } from "@/components/ui/scroll-spy";

export const Header = ({ setRegisterOpen, setLoginOpen }: { setRegisterOpen: (arg0: boolean) => void, setLoginOpen: (arg0: boolean) => void }) => {
    const setTheme = useThemeStore((state) => state.setTheme);
    const theme = useThemeStore((state) => state.theme);

    console.log(useThemeStore())

    const isAuthed = useAuthStore((state) => state.isAuthed());


    return (
        <header className="sticky top-0 z-30 border-b border-border bg-background">
            <nav className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6" aria-label="Navegación principal">
                <Link to="/" className="flex items-center gap-2" aria-label="Inicio de TrustLink Control">
                    <BrandLogo className="h-8 sm:h-9" />
                </Link>

                <ScrollSpyNav>
                    <div className="hidden items-center gap-6 text-sm font-medium text-muted-foreground md:flex">
                        <ScrollSpyLink value='inicio' className="rounded py-2 hover:text-foreground">Inicio</ScrollSpyLink>
                        <ScrollSpyLink value='beneficios' className="rounded py-2 hover:text-foreground">Beneficios</ScrollSpyLink>
                        <ScrollSpyLink value='como-funciona' className="rounded py-2 hover:text-foreground">Cómo funciona</ScrollSpyLink>
                        <ScrollSpyLink value='contacto' className="rounded py-2 hover:text-foreground">Contacto</ScrollSpyLink>
                    </div>
                </ScrollSpyNav>

                <div className="flex items-center gap-2">
                    <ThemeToggle
                        variant="pill"
                        value={theme}
                        onValueChange={(next) => {
                            if (next !== 'system') setTheme(next);
                        }}
                    />

                    {isAuthed ? (
                        <DashboardUserMenu />
                    ) : (
                        <>
                            <Button variant="ghost" className="hidden sm:inline-flex" onClick={() => setLoginOpen(true)}>
                                Iniciar sesión
                            </Button>
                            <Button onClick={() => setRegisterOpen(true)}>Crear cuenta</Button>
                        </>
                    )}
                </div>
            </nav>
        </header>
    )
}