import { Suspense, type ReactNode } from "react";
import { BotonCerrarSesion } from "@/components/boton-cerrar-sesion";
import { ControlDeRol } from "@/components/control-de-rol";
import { Logo } from "@/components/logo";
import { NavegacionApp } from "@/components/navegacion-app";
import { Skeleton } from "@/components/ui/skeleton";
import type { Rol } from "@/lib/auth";

/** Marco de las secciones privadas: navegación por rol + control de rol + contenido. */
export function MarcoApp({ rol, children }: { rol: Rol; children: ReactNode }) {
  return (
    <div className="flex min-h-full flex-1">
      <NavegacionApp rol={rol} />
      <div className="flex min-w-0 flex-1 flex-col md:pl-60">
        <header className="flex h-14 items-center justify-between border-b bg-card px-4 md:hidden">
          <Logo />
          <BotonCerrarSesion className="w-auto" />
        </header>
        <main className="flex-1 px-4 pt-6 pb-24 md:px-8 md:pb-8">
          <Suspense fallback={<CargandoPagina />}>
            <ControlDeRol rol={rol}>{children}</ControlDeRol>
          </Suspense>
        </main>
      </div>
    </div>
  );
}

/** Esqueleto mientras carga una página privada: lo usan MarcoApp y el loading.tsx de cada página privada (EM-39). */
export function CargandoPagina() {
  return (
    <div className="mx-auto w-full max-w-3xl space-y-4" aria-busy="true" aria-label="Cargando">
      <Skeleton className="h-8 w-48" />
      <Skeleton className="h-40 w-full" />
    </div>
  );
}
