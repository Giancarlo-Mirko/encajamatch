"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { INICIO_DE_ROL } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";

export type EstadoFormulario = {
  error?: string;
  aviso?: string;
  valores?: { nombre?: string; apellidos?: string; email?: string; rol?: string };
};

const CREDENCIALES_INCORRECTAS = "Correo o contraseña incorrectos";

/** Junta los espacios repetidos. NFC une la tilde suelta que mandan algunos teclados (e + ´ → é). */
function limpiar(texto: FormDataEntryValue | null) {
  return String(texto ?? "")
    .normalize("NFC")
    .replace(/\s+/g, " ")
    .trim();
}

/** Letras de cualquier idioma (con tildes y ñ), espacios, apóstrofo y guion; al menos una letra. */
const esNombre = (texto: string) => /^[\p{L} '’-]+$/u.test(texto) && /\p{L}/u.test(texto);

/** El admin nunca se elige al registrarse: se asigna por SQL (EM-2). */
function esRolDeRegistro(rol: unknown): rol is "estudiante" | "organizacion" {
  return rol === "estudiante" || rol === "organizacion";
}

/**
 * Devuelve ?volver= solo si apunta a esta misma app. El parser de URL resuelve igual que
 * el navegador los casos como //otro.com o /\otro.com, que llevarían a otro sitio.
 */
function destinoInterno(volver: FormDataEntryValue | null) {
  if (typeof volver !== "string" || !volver.startsWith("/")) return null;
  const base = "http://encajamatch.invalid";
  try {
    const url = new URL(volver, base);
    return url.origin === base ? url.pathname + url.search + url.hash : null;
  } catch {
    return null;
  }
}

export async function iniciarSesion(_: EstadoFormulario, datos: FormData): Promise<EstadoFormulario> {
  const email = String(datos.get("email") ?? "").trim();
  const supabase = await crearClienteServidor();
  const { data, error } = await supabase.auth.signInWithPassword({
    email,
    password: String(datos.get("password") ?? ""),
  });
  // Un solo mensaje para cualquier fallo: no revela si el correo existe.
  if (error || !data.user) return { error: CREDENCIALES_INCORRECTAS, valores: { email } };

  const { data: perfil } = await supabase.from("perfiles").select("rol").eq("id", data.user.id).single();
  if (!perfil) return { error: CREDENCIALES_INCORRECTAS, valores: { email } };

  // La sesión cambió: los layouts ya montados (como el de las páginas públicas, EM-36) deben volver a leerla.
  revalidatePath("/", "layout");
  redirect(destinoInterno(datos.get("volver")) ?? INICIO_DE_ROL[perfil.rol]);
}

export async function crearCuenta(_: EstadoFormulario, datos: FormData): Promise<EstadoFormulario> {
  const nombre = limpiar(datos.get("nombre"));
  const apellidos = limpiar(datos.get("apellidos"));
  const email = String(datos.get("email") ?? "").trim();
  const password = String(datos.get("password") ?? "");
  const rol = datos.get("rol");
  const valores = { nombre, apellidos, email, rol: typeof rol === "string" ? rol : undefined };

  // Se valida aquí aunque el formulario ya lo haga: la acción se puede llamar sin él.
  if (!esRolDeRegistro(rol)) return { error: "Elige si eres estudiante u organización.", valores };
  if (!nombre || !apellidos || nombre.length > 50 || apellidos.length > 50) {
    return { error: "Escribe tu nombre y tus apellidos (hasta 50 caracteres cada uno).", valores };
  }
  if (!esNombre(nombre) || !esNombre(apellidos)) return { error: "Usa solo letras en tu nombre y apellidos.", valores };
  if (password.length < 8) return { error: "La contraseña debe tener al menos 8 caracteres.", valores };
  if (password !== datos.get("confirmacion")) return { error: "Las contraseñas no coinciden.", valores };

  const supabase = await crearClienteServidor();
  // El trigger de EM-2 crea el perfil con este rol. perfiles.nombre guarda el nombre completo.
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { rol, nombre: `${nombre} ${apellidos}` } },
  });
  if (error) {
    const yaExiste = error.code === "user_already_exists" || error.code === "email_exists";
    return {
      error: yaExiste
        ? "Ya existe una cuenta con ese correo. Inicia sesión."
        : "No pudimos crear tu cuenta. Revisa tus datos e inténtalo de nuevo.",
      valores,
    };
  }
  // Solo pasa si se activa "Confirm email" en Supabase (en este proyecto está desactivado).
  if (!data.session) return { aviso: "Revisa tu correo para confirmar tu cuenta y luego inicia sesión." };

  // La sesión cambió: los layouts ya montados (como el de las páginas públicas, EM-36) deben volver a leerla.
  revalidatePath("/", "layout");
  redirect(INICIO_DE_ROL[rol]);
}

export async function cerrarSesion() {
  const supabase = await crearClienteServidor();
  // "local" cierra solo esta sesión, no las del mismo usuario en otros dispositivos.
  await supabase.auth.signOut({ scope: "local" });
  // La sesión cambió: los layouts ya montados (como el de las páginas públicas, EM-36) deben volver a leerla.
  revalidatePath("/", "layout");
  redirect("/");
}
