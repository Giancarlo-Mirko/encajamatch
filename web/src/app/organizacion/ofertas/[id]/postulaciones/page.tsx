import type { Metadata } from "next";
import { SearchX, Users } from "lucide-react";
import { EstadoVacio } from "@/components/estado-vacio";
import { Badge } from "@/components/ui/badge";
import { exigirRol } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import type { Enums } from "@/types/supabase";
import { Acciones } from "./acciones";

export const metadata: Metadata = { title: "Postulaciones" };

/** Colores de docs/diseno.md §2, los mismos que ve el estudiante. El texto siempre acompaña al color. */
const ESTADOS: Record<Enums<"estado_postulacion">, { texto: string; clase: string }> = {
  enviada: { texto: "Enviada", clase: "bg-muted text-muted-foreground" },
  en_revision: { texto: "En revisión", clase: "bg-aviso text-white" },
  aceptada: { texto: "Aceptada", clase: "bg-exito text-white" },
  rechazada: { texto: "Rechazada", clase: "bg-destructive text-white" },
};

const VOLVER = { href: "/organizacion/ofertas", texto: "Ver mis ofertas" };

export default async function Pagina({ params }: PageProps<"/organizacion/ofertas/[id]/postulaciones">) {
  const { id } = await params;
  const usuario = await exigirRol("organizacion");
  const supabase = await crearClienteServidor();
  // Solo las propias: la RLS deja leer las ofertas publicadas de otras, pero no sus postulaciones.
  const { data: oferta } = await supabase
    .from("ofertas")
    .select("id, titulo")
    .eq("id", id)
    .eq("organizacion_id", usuario.id)
    .maybeSingle();
  const { data } = oferta
    ? await supabase
        .from("postulaciones")
        .select("id, estado, creado_en, estudiantes(cv_path, ciclo, carreras(nombre), perfiles(nombre))")
        .eq("oferta_id", oferta.id)
        .order("creado_en", { ascending: false })
    : { data: null };
  const postulaciones = data ?? [];

  return (
    <section className="mx-auto w-full max-w-3xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Postulaciones</h1>
        {oferta && <p className="text-muted-foreground">{oferta.titulo}</p>}
      </div>
      {!oferta ? (
        <EstadoVacio
          icono={SearchX}
          titulo="No encontramos esta oferta"
          descripcion="Puede que no exista o que sea de otra organización."
          accion={VOLVER}
        />
      ) : postulaciones.length === 0 ? (
        <EstadoVacio
          icono={Users}
          titulo="Todavía nadie postula a esta oferta"
          descripcion="Cuando un estudiante postule, aquí verás su perfil y su CV."
          accion={VOLVER}
        />
      ) : (
        <ul className="space-y-3">
          {postulaciones.map((p) => {
            const e = p.estudiantes;
            const nombre = e?.perfiles?.nombre ?? "Estudiante";
            return (
              <li key={p.id} aria-label={nombre} className="space-y-3 rounded-xl border bg-card p-4">
                <div className="flex items-start gap-3">
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <h2 className="font-semibold leading-snug">{nombre}</h2>
                    {e?.carreras && (
                      <p className="text-sm text-muted-foreground">
                        {e.carreras.nombre}
                        {e.ciclo && ` · ciclo ${e.ciclo}`}
                      </p>
                    )}
                    <p className="text-sm text-muted-foreground">
                      Postuló el{" "}
                      {new Date(p.creado_en).toLocaleDateString("es-PE", { dateStyle: "long", timeZone: "America/Lima" })}
                    </p>
                  </div>
                  <Badge className={`text-[13px] ${ESTADOS[p.estado].clase}`}>{ESTADOS[p.estado].texto}</Badge>
                </div>
                <Acciones id={p.id} estado={p.estado} cvPath={e?.cv_path ?? null} nombre={nombre} />
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
