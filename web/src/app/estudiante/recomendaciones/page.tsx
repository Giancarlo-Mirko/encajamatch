import type { Metadata } from "next";
import { exigirRol } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { ListaRecomendaciones } from "./lista-recomendaciones";

export const metadata: Metadata = { title: "Recomendadas para ti" };

/**
 * EM-20. Las recomendaciones las calcula Flask (/api/match/estudiante). Aquí solo se lee lo que necesita
 * "Postular" (EM-22): si tiene CV y a qué ofertas ya postuló.
 */
export default async function Pagina() {
  const usuario = await exigirRol("estudiante");
  const supabase = await crearClienteServidor();
  const [{ data: estudiante }, { data: postulaciones }] = await Promise.all([
    supabase.from("estudiantes").select("cv_path").eq("id", usuario.id).maybeSingle(),
    supabase.from("postulaciones").select("oferta_id").eq("estudiante_id", usuario.id),
  ]);

  return (
    <section className="mx-auto w-full max-w-5xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Recomendadas para ti</h1>
        <p className="text-muted-foreground">Ordenadas por qué tanto encajan con tu perfil.</p>
      </div>
      <ListaRecomendaciones
        estudianteId={usuario.id}
        tieneCv={Boolean(estudiante?.cv_path)}
        postuladas={(postulaciones ?? []).map((p) => p.oferta_id)}
      />
    </section>
  );
}
