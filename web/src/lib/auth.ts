import { redirect } from "next/navigation";
import { cache } from "react";
import { crearClienteServidor } from "@/lib/supabase/server";
import type { Enums } from "@/types/supabase";

export type Rol = Enums<"rol">;

export const INICIO_DE_ROL: Record<Rol, string> = {
  estudiante: "/estudiante/perfil",
  organizacion: "/organizacion/perfil",
  admin: "/admin",
};

/** El primer ítem del menú de cada rol: adonde lleva «Mi panel» desde las páginas públicas. */
export const PANEL_DE_ROL: Record<Rol, string> = {
  estudiante: "/estudiante/recomendaciones",
  organizacion: "/organizacion/ofertas",
  admin: "/admin",
};

/**
 * Usuario con sesión y su rol, o null. Lee cookies: úsalo dentro de un <Suspense>.
 * Supabase mira la hora para saber si el token venció: quien la llama dentro de un <Suspense> hace antes
 * `await connection()`, o Next avisa de Date.now() al prerenderizar. No va aquí: las páginas también la
 * llaman (exigirRol) fuera de un <Suspense> propio y Next lo marcaría al navegar.
 * cache(): la cabecera y la página lo piden en la misma petición y se consulta una sola vez.
 */
export const usuarioActual = cache(async function usuarioActual() {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) return null;

  const { data: perfil } = await supabase.from("perfiles").select("rol, nombre").eq("id", id).single();
  if (!perfil) return null;
  return { id, rol: perfil.rol, nombre: perfil.nombre };
});

export type Usuario = NonNullable<Awaited<ReturnType<typeof usuarioActual>>>;

/** Exige un rol: sin sesión va a /login y con otro rol va a su propio inicio. */
export async function exigirRol(rol: Rol) {
  const usuario = await usuarioActual();
  if (!usuario) redirect("/login");
  if (usuario.rol !== rol) redirect(INICIO_DE_ROL[usuario.rol]);
  return usuario;
}
