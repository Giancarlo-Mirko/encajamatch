import { connection } from "next/server";
import type { ReactNode } from "react";
import { exigirRol, type Rol } from "@/lib/auth";

/**
 * Muestra el contenido solo al rol indicado; si no, redirige.
 * Lee la sesión, así que va dentro de un <Suspense> (lo pone MarcoApp).
 * Es una ayuda de navegación: la seguridad real de los datos la da la RLS.
 */
export async function ControlDeRol({ rol, children }: { rol: Rol; children: ReactNode }) {
  await connection(); // ver usuarioActual
  await exigirRol(rol);
  return children;
}
