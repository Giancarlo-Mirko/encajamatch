import type { Metadata } from "next";
import Link from "next/link";
import { DatosDeCuenta } from "@/components/datos-de-cuenta";
import { exigirRol } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { FormularioPerfil } from "./formulario-perfil";
import { COLUMNAS } from "./perfil";

export const metadata: Metadata = { title: "Mi perfil" };

export default async function Pagina() {
  const usuario = await exigirRol("estudiante");
  const supabase = await crearClienteServidor();
  const [perfil, carreras, habilidades, cuenta] = await Promise.all([
    supabase.from("estudiantes").select(`${COLUMNAS}, cv_path`).eq("id", usuario.id).maybeSingle(),
    supabase.from("carreras").select("slug, nombre").order("nombre"),
    supabase.from("habilidades").select("slug, nombre").order("nombre"),
    supabase.from("perfiles").select("nombre").eq("id", usuario.id).single(),
  ]);

  return (
    <section className="mx-auto w-full max-w-3xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Mi perfil</h1>
        <p className="text-muted-foreground">Con estos datos te recomendamos las ofertas que encajan contigo.</p>
        <p className="text-sm text-muted-foreground">
          ¿Tienes tu CV en PDF?{" "}
          <Link href="/estudiante/cv" className="font-medium text-primary underline-offset-4 hover:underline">
            Sube tu CV
          </Link>{" "}
          para que las recomendaciones consideren tu experiencia.
        </p>
      </div>
      <FormularioPerfil
        estudianteId={usuario.id}
        carreras={carreras.data ?? []}
        habilidades={habilidades.data ?? []}
        perfil={perfil.data}
        tieneCv={Boolean(perfil.data?.cv_path)}
      />
      <DatosDeCuenta nombre={cuenta.data?.nombre ?? ""} />
    </section>
  );
}
