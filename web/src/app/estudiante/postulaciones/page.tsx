import type { Metadata } from "next";
import Link from "next/link";
import { Send } from "lucide-react";
import { EstadoVacio } from "@/components/estado-vacio";
import { Badge } from "@/components/ui/badge";
import { exigirRol } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import type { Enums } from "@/types/supabase";

export const metadata: Metadata = { title: "Mis postulaciones" };

/** Colores de docs/diseno.md §2. El texto siempre acompaña al color. */
const ESTADOS: Record<Enums<"estado_postulacion">, { texto: string; clase: string }> = {
  enviada: { texto: "Enviada", clase: "bg-muted text-muted-foreground" },
  en_revision: { texto: "En revisión", clase: "bg-aviso text-white" },
  aceptada: { texto: "Aceptada", clase: "bg-exito text-white" },
  rechazada: { texto: "Rechazada", clase: "bg-destructive text-white" },
};

export default async function Pagina() {
  const usuario = await exigirRol("estudiante");
  const supabase = await crearClienteServidor();
  // Si la oferta ya no está publicada, la RLS la oculta: `ofertas` llega null.
  const { data } = await supabase
    .from("postulaciones")
    .select("id, estado, creado_en, ofertas(id, titulo, organizaciones(nombre))")
    .eq("estudiante_id", usuario.id)
    .order("creado_en", { ascending: false });
  const postulaciones = data ?? [];

  return (
    <section className="mx-auto w-full max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Mis postulaciones</h1>
      {postulaciones.length === 0 ? (
        <EstadoVacio
          icono={Send}
          titulo="Todavía no postulas a ninguna oferta"
          descripcion="Cuando postules, aquí verás en qué estado está cada postulación."
          accion={{ href: "/ofertas", texto: "Ver ofertas" }}
        />
      ) : (
        <ul className="space-y-3">
          {postulaciones.map((p) => (
            <li key={p.id} className="flex flex-col gap-2 rounded-xl border bg-card p-4 sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1 space-y-0.5">
                <h2 className="font-semibold leading-snug">
                  {p.ofertas ? (
                    <Link href={`/ofertas/${p.ofertas.id}`} className="hover:underline">
                      {p.ofertas.titulo}
                    </Link>
                  ) : (
                    "Oferta que ya no está publicada"
                  )}
                </h2>
                {p.ofertas?.organizaciones && (
                  <p className="text-sm text-muted-foreground">{p.ofertas.organizaciones.nombre}</p>
                )}
                <p className="text-sm text-muted-foreground">
                  Postulaste el{" "}
                  {new Date(p.creado_en).toLocaleDateString("es-PE", { dateStyle: "long", timeZone: "America/Lima" })}
                </p>
              </div>
              <Badge className={`self-start text-[13px] sm:self-center ${ESTADOS[p.estado].clase}`}>
                {ESTADOS[p.estado].texto}
              </Badge>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
