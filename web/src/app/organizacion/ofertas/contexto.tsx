import { Building2 } from "lucide-react";
import { EstadoVacio } from "@/components/estado-vacio";
import { exigirRol } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";

/**
 * Lo que necesitan "nueva" y "editar": la organización, su verificación y los catálogos.
 * Lee la sesión: se usa dentro del <Suspense> que pone MarcoApp.
 */
export async function cargarContexto() {
  const usuario = await exigirRol("organizacion");
  const supabase = await crearClienteServidor();
  const [organizacion, carreras, habilidades] = await Promise.all([
    supabase.from("organizaciones").select("verificada").eq("id", usuario.id).maybeSingle(),
    supabase.from("carreras").select("slug, nombre").order("nombre"),
    supabase.from("habilidades").select("slug, nombre").order("nombre"),
  ]);
  return {
    usuario,
    supabase,
    organizacion: organizacion.data,
    carreras: carreras.data ?? [],
    habilidades: habilidades.data ?? [],
  };
}

/** Sin fila en organizaciones no se pueden crear ofertas (la FK lo exige): primero el perfil (EM-12). */
export function SinPerfilDeOrganizacion() {
  return (
    <EstadoVacio
      icono={Building2}
      titulo="Primero completa el perfil de tu organización"
      descripcion="Lo necesitamos para mostrar quién publica la oferta y para verificar tu organización."
      accion={{ href: "/organizacion/perfil", texto: "Completar perfil" }}
    />
  );
}
