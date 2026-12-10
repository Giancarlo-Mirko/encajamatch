import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import { BotonCerrarSesion } from "@/components/boton-cerrar-sesion";
import { Logo } from "@/components/logo";
import { NavegacionApp } from "@/components/navegacion-app";
import { buttonVariants } from "@/components/ui/button";
import { usuarioActual } from "@/lib/auth";

/**
 * Sin sesión: cabecera pública con «Ingresar». Con sesión: el menú de la app (EM-36), para no perder
 * el panel ni «Cerrar sesión» al abrir «Ofertas». El contenido deja el espacio del menú con `has-[…]`.
 */
export default function LayoutPublico({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col has-[[data-con-sesion]]:pb-16 md:has-[[data-con-sesion]]:pb-0 md:has-[[data-con-sesion]]:pl-60">
      <Suspense fallback={<Cabecera />}>
        <CabeceraSegunSesion />
      </Suspense>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
    </div>
  );
}

async function CabeceraSegunSesion() {
  const usuario = await usuarioActual();
  if (!usuario) {
    return (
      <Cabecera>
        <nav aria-label="Navegación principal" className="flex items-center gap-1">
          <Link href="/ofertas" className={buttonVariants({ variant: "ghost", className: "h-11 px-3" })}>
            Ofertas
          </Link>
          <Link href="/login" className={buttonVariants({ className: "h-11 px-4" })}>
            Ingresar
          </Link>
        </nav>
      </Cabecera>
    );
  }
  return (
    <div data-con-sesion>
      <NavegacionApp rol={usuario.rol} />
      <div className="md:hidden">
        <Cabecera>
          <BotonCerrarSesion className="w-auto" />
        </Cabecera>
      </div>
    </div>
  );
}

function Cabecera({ children }: { children?: ReactNode }) {
  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-2 px-4">
        <Logo />
        {children}
      </div>
    </header>
  );
}
