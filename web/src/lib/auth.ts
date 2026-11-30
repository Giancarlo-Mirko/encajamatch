import { redirect } from "next/navigation";
import { crearClienteServidor } from "@/lib/supabase/server";
import type { Enums } from "@/types/supabase";

export type Rol = Enums<"rol">;

export const INICIO_DE_ROL: Record<Rol, string> = {
  estudiante: "/estudiante/perfil",
  organizacion: "/organizacion/perfil",
  admin: "/admin",
};

/** Usuario con sesión y su rol, o null. Lee cookies: úsalo dentro de un <Suspense>. */
export async function usuarioActual() {
  const supabase = await crearClienteServidor();
  const { data } = await supabase.auth.getClaims();
  const id = data?.claims?.sub;
  if (!id) return null;

  const { data: perfil } = await supabase.from("perfiles").select("rol, nombre").eq("id", id).single();
  if (!perfil) return null;
  return { id, rol: perfil.rol, nombre: perfil.nombre };
}

/** Exige un rol: sin sesión va a /login y con otro rol va a su propio inicio. */
export async function exigirRol(rol: Rol) {
  const usuario = await usuarioActual();
  if (!usuario) redirect("/login");
  if (usuario.rol !== rol) redirect(INICIO_DE_ROL[usuario.rol]);
  return usuario;
}
