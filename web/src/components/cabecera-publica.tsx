import Link from "next/link";
import { LayoutDashboard } from "lucide-react";
import { BotonCerrarSesion } from "@/components/boton-cerrar-sesion";
import { Logo } from "@/components/logo";
import { buttonVariants } from "@/components/ui/button";
import { PANEL_DE_ROL, type Usuario } from "@/lib/auth";
import { cn } from "@/lib/utils";

const ENLACE = buttonVariants({ variant: "ghost", className: "h-11 px-3" });

/**
 * Cabecera superior de las páginas públicas.
 * usuario: undefined mientras se lee la sesión (solo «Ofertas»), null sin sesión e Usuario con sesión.
 */
export function CabeceraPublica({ usuario }: { usuario?: Usuario | null }) {
  return (
    <header className="sticky top-0 z-40 border-b bg-card/90 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-2 px-4">
        <Logo />
        <nav aria-label="Navegación principal" className="flex items-center gap-1">
          <Link href="/ofertas" className={cn(ENLACE, usuario && "hidden sm:inline-flex")}>
            Ofertas
          </Link>
          {usuario === null && (
            <>
              <Link href="/login" className={ENLACE}>
                Ingresar
              </Link>
              <Link href="/registro" className={cn(buttonVariants({ className: "h-11 px-4" }), "hidden sm:inline-flex")}>
                Crear cuenta
              </Link>
            </>
          )}
          {usuario && (
            <>
              <Link href={PANEL_DE_ROL[usuario.rol]} className={buttonVariants({ className: "h-11 px-4" })}>
                <LayoutDashboard className="size-5" aria-hidden />
                Mi panel
              </Link>
              <BotonCerrarSesion compacto className="w-auto" />
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
