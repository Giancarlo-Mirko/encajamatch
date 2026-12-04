import type { Metadata } from "next";
import { exigirRol } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { GestorCv } from "./gestor-cv";

export const metadata: Metadata = { title: "Mi CV" };

export default async function Pagina() {
  const usuario = await exigirRol("estudiante");
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("estudiantes")
    .select("cv_path, embedding_estado")
    .eq("id", usuario.id)
    .maybeSingle();

  return (
    <section className="mx-auto w-full max-w-3xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Mi CV</h1>
        <p className="text-muted-foreground">Con tu CV las recomendaciones consideran tu experiencia.</p>
      </div>
      <GestorCv
        estudianteId={usuario.id}
        filaExiste={data !== null}
        estadoInicial={data?.cv_path ? data.embedding_estado : null}
      />
    </section>
  );
}
