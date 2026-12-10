"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, useEffect, type ReactNode } from "react";
import { Briefcase, CirclePlus, FileText, House, Search, ShieldCheck, User, type LucideIcon } from "lucide-react";
import { BotonCerrarSesion } from "@/components/boton-cerrar-sesion";
import { Logo } from "@/components/logo";
import type { Rol } from "@/lib/auth";
import { recordarRol, useRolVisto } from "@/lib/rol-visto";
import { cn } from "@/lib/utils";

type Item = { href: string; texto: string; icono: LucideIcon };

const ITEMS: Record<Rol, Item[]> = {
  estudiante: [
    { href: "/estudiante/recomendaciones", texto: "Inicio", icono: House },
    { href: "/ofertas", texto: "Ofertas", icono: Search },
    { href: "/estudiante/postulaciones", texto: "Postulaciones", icono: FileText },
    { href: "/estudiante/perfil", texto: "Perfil", icono: User },
  ],
  organizacion: [
    { href: "/organizacion/ofertas", texto: "Mis ofertas", icono: Briefcase },
    { href: "/organizacion/ofertas/nueva", texto: "Nueva oferta", icono: CirclePlus },
    { href: "/organizacion/perfil", texto: "Perfil", icono: User },
  ],
  admin: [
    { href: "/admin", texto: "Panel", icono: ShieldCheck },
    { href: "/ofertas", texto: "Ofertas", icono: Search },
  ],
};

const COLUMNAS: Record<number, string> = { 2: "grid-cols-2", 3: "grid-cols-3", 4: "grid-cols-4" };

/** El ítem activo es el de ruta más larga que coincide (así "Nueva oferta" no activa también "Mis ofertas"). */
function itemActivo(items: Item[], ruta: string) {
  return items
    .filter((i) => ruta === i.href || ruta.startsWith(`${i.href}/`))
    .sort((a, b) => b.href.length - a.href.length)[0]?.href;
}

/**
 * Barra inferior en móvil y menú lateral desde md (docs/diseno.md §5).
 * La ruta actual es un dato de la petición: el menú se prerenderiza sin ítem activo
 * y el resaltado llega dentro del <Suspense> (requisito de Cache Components).
 */
export function NavegacionApp({ rol }: { rol: Rol }) {
  useEffect(() => recordarRol(rol), [rol]);
  return (
    <Suspense fallback={<Barras items={ITEMS[rol]} />}>
      <BarrasConRutaActiva rol={rol} />
    </Suspense>
  );
}

/** Fallback de las páginas públicas mientras se lee la sesión: el menú del último rol visto, o sinSesion (EM-39). */
export function SegunRolVisto({ menus, sinSesion }: { menus: Record<Rol, ReactNode>; sinSesion: ReactNode }) {
  const rol = useRolVisto();
  return rol ? menus[rol] : sinSesion;
}

function BarrasConRutaActiva({ rol }: { rol: Rol }) {
  const ruta = usePathname();
  const items = ITEMS[rol];
  return <Barras items={items} activo={itemActivo(items, ruta)} />;
}

function Barras({ items, activo }: { items: Item[]; activo?: string }) {
  return (
    <>
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col gap-6 border-r bg-card px-3 py-5 md:flex">
        <Logo className="px-3" />
        <nav aria-label="Navegación principal" className="flex flex-col gap-1">
          {items.map(({ href, texto, icono: Icono }) => (
            <Link
              key={href}
              href={href}
              aria-current={href === activo ? "page" : undefined}
              className={cn(
                "flex h-11 items-center gap-3 rounded-lg px-3 text-sm font-medium transition-colors",
                href === activo ? "bg-secondary text-secondary-foreground" : "text-muted-foreground hover:bg-muted",
              )}
            >
              <Icono className="size-5" aria-hidden />
              {texto}
            </Link>
          ))}
        </nav>
        <BotonCerrarSesion className="mt-auto" />
      </aside>

      <nav
        aria-label="Navegación principal"
        className={cn(
          "fixed inset-x-0 bottom-0 z-40 grid border-t bg-card pb-[env(safe-area-inset-bottom)] md:hidden",
          COLUMNAS[items.length],
        )}
      >
        {items.map(({ href, texto, icono: Icono }) => (
          <Link
            key={href}
            href={href}
            aria-current={href === activo ? "page" : undefined}
            className={cn(
              "flex min-h-14 flex-col items-center justify-center gap-0.5 text-[13px]",
              href === activo ? "font-semibold text-primary" : "text-muted-foreground",
            )}
          >
            <Icono className="size-5.5" aria-hidden />
            {texto}
          </Link>
        ))}
      </nav>
    </>
  );
}
