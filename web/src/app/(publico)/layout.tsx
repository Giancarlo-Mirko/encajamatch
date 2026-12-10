import { Suspense, type ReactNode } from "react";
import { BotonCerrarSesion } from "@/components/boton-cerrar-sesion";
import { CabeceraPublica } from "@/components/cabecera-publica";
import { Logo } from "@/components/logo";
import { NavegacionApp, SegunRolVisto } from "@/components/navegacion-app";
import { usuarioActual, type Rol } from "@/lib/auth";

/**
 * Páginas públicas menos la landing, que tiene su propia cabecera (EM-37).
 * Sin sesión: cabecera pública con «Ingresar». Con sesión: el menú de la app (EM-36), para no perder
 * el panel ni «Cerrar sesión» al abrir «Ofertas». El contenido deja el espacio del menú con `has-[…]`.
 * Mientras se lee la sesión, si se viene de una página con menú, ya se muestra ese menú (EM-39).
 */
export default function LayoutPublico({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col has-[[data-con-sesion]]:pb-16 md:has-[[data-con-sesion]]:pb-0 md:has-[[data-con-sesion]]:pl-60">
      <Suspense fallback={<SegunRolVisto menus={MENUS} sinSesion={<CabeceraPublica />} />}>
        <CabeceraSegunSesion />
      </Suspense>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
    </div>
  );
}

async function CabeceraSegunSesion() {
  const usuario = await usuarioActual();
  return usuario ? MENUS[usuario.rol] : <CabeceraPublica usuario={null} />;
}

/** El menú de la app (EM-36) con la barra superior del móvil. */
function MenuConSesion({ rol }: { rol: Rol }) {
  return (
    <div data-con-sesion>
      <NavegacionApp rol={rol} />
      <div className="md:hidden">
        <Cabecera>
          <BotonCerrarSesion className="w-auto" />
        </Cabecera>
      </div>
    </div>
  );
}

const MENUS: Record<Rol, ReactNode> = {
  estudiante: <MenuConSesion rol="estudiante" />,
  organizacion: <MenuConSesion rol="organizacion" />,
  admin: <MenuConSesion rol="admin" />,
};

/** Barra superior del móvil con sesión: la misma de MarcoApp. */
function Cabecera({ children }: { children: ReactNode }) {
  return (
    <header className="border-b bg-card">
      <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-2 px-4">
        <Logo />
        {children}
      </div>
    </header>
  );
}
