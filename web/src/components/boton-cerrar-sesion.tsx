"use client";

import { LogOut } from "lucide-react";
import { cerrarSesion } from "@/app/(auth)/acciones";
import { recordarRol } from "@/lib/rol-visto";
import { cn } from "@/lib/utils";

/**
 * Cierra la sesión y vuelve a "/". Sirve en Server y Client Components.
 * Olvida el rol visto: sin sesión, /ofertas ya no debe mostrar el menú mientras carga (EM-39).
 * compacto: en móvil solo se ve el ícono (el texto queda para el lector de pantalla).
 */
export function BotonCerrarSesion({ className, compacto }: { className?: string; compacto?: boolean }) {
  return (
    <form action={cerrarSesion} onSubmit={() => recordarRol(null)}>
      <button
        type="submit"
        className={cn(
          "flex h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted",
          className,
        )}
      >
        <LogOut className="size-5" aria-hidden />
        <span className={compacto ? "sr-only sm:not-sr-only" : undefined}>Cerrar sesión</span>
      </button>
    </form>
  );
}
