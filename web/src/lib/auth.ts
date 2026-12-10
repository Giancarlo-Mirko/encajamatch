import { redirect } from "next/navigation";
import { connection } from "next/server";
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
 * Id y rol del usuario con sesión, o null. Lee cookies: úsalo dentro de un <Suspense>.
 * "use cache: private" (no se guarda en el servidor entre peticiones):
 * - Supabase mira la hora para saber si el token venció, y aquí dentro Next lo permite sin connection().
 * - Lo que depende de la sesión (el menú de la app en /ofertas) entra en el App Shell que el navegador
 *   precarga por sesión: al navegar no se ve primero la cabecera pública (EM-39).
 * - Varias llamadas en la misma petición comparten el resultado.
 * Cerrar o iniciar sesión hace revalidatePath("/", "layout"), que lo descarta. Solo lleva lo que no cambia
 * mientras dura la sesión: el nombre se edita en el perfil y lo consulta la página que lo muestra.
 */
export async function usuarioActual() {
  "use cache: private";
  const supabase = await crearClienteServidor();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) return null;

  const { data: perfil } = await supabase.from("perfiles").select("rol").eq("id", id).single();
  if (!perfil) return null;
  return { id, rol: perfil.rol };
}

export type Usuario = NonNullable<Awaited<ReturnType<typeof usuarioActual>>>;

/**
 * Exige un rol: sin sesión va a /login y con otro rol va a su propio inicio.
 * connection(): después, la página consulta Supabase, que mira la hora (Date.now) en cada consulta.
 * La página espera dentro del <Suspense> de su loading.tsx (EM-39): al navegar, el esqueleto sale al instante.
 */
export async function exigirRol(rol: Rol) {
  const usuario = await usuarioActual();
  if (!usuario) redirect("/login");
  if (usuario.rol !== rol) redirect(INICIO_DE_ROL[usuario.rol]);
  await connection();
  return usuario;
}
