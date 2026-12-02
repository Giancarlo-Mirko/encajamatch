import type { Metadata } from "next";
import { exigirRol } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { FormularioPerfil } from "./formulario-perfil";
import { COLUMNAS } from "./perfil";

export const metadata: Metadata = { title: "Mi perfil" };

export default async function Pagina() {
  const usuario = await exigirRol("estudiante");
  const supabase = await crearClienteServidor();
  const [perfil, carreras, habilidades] = await Promise.all([
    supabase.from("estudiantes").select(COLUMNAS).eq("id", usuario.id).maybeSingle(),
    supabase.from("carreras").select("slug, nombre").order("nombre"),
    supabase.from("habilidades").select("slug, nombre").order("nombre"),
  ]);

  return (
    <section className="mx-auto w-full max-w-3xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Mi perfil</h1>
        <p className="text-muted-foreground">Con estos datos te recomendamos las ofertas que encajan contigo.</p>
      </div>
      <FormularioPerfil
        estudianteId={usuario.id}
        carreras={carreras.data ?? []}
        habilidades={habilidades.data ?? []}
        perfil={perfil.data}
      />
    </section>
  );
}
