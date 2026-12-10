import { useSyncExternalStore } from "react";
import type { Rol } from "@/lib/auth";

/**
 * El rol del último menú de la app que se mostró en esta pestaña (EM-39).
 * Al ir del panel a /ofertas, la sesión se confirma en el servidor y mientras tanto se ve el fallback:
 * con esto, el fallback ya muestra el menú en vez de la cabecera pública y no hay pestañeo.
 * Solo decide qué se ve un instante: lo que muestra la página lo decide después el servidor.
 */
let rolVisto: Rol | null = null;

export function recordarRol(rol: Rol | null) {
  rolVisto = rol;
}

const sinCambios = () => () => {};

/** null en el servidor y al hidratar una visita directa: ahí no hay un menú anterior. */
export function useRolVisto() {
  return useSyncExternalStore(sinCambios, () => rolVisto, () => null);
}
