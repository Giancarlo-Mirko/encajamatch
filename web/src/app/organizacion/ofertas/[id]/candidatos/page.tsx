import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { exigirRol } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { ListaCandidatos } from "./lista-candidatos";

export const metadata: Metadata = { title: "Candidatos sugeridos" };

/** EM-21. Los candidatos los calcula Flask (/api/match/ofertas/{id}); aquí solo se comprueba que la oferta sea propia. */
export default async function Pagina({ params }: PageProps<"/organizacion/ofertas/[id]/candidatos">) {
  const { id } = await params;
  const usuario = await exigirRol("organizacion");
  const supabase = await crearClienteServidor();
  const { data: oferta } = await supabase
    .from("ofertas")
    .select("id, titulo")
    .eq("id", id)
    .eq("organizacion_id", usuario.id)
    .maybeSingle();
  if (!oferta) notFound();

  return (
    <section className="mx-auto w-full max-w-3xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Candidatos sugeridos</h1>
        <p className="text-muted-foreground">{oferta.titulo}</p>
      </div>
      <ListaCandidatos ofertaId={oferta.id} />
    </section>
  );
}
