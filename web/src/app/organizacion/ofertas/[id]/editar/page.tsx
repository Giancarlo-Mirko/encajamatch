import type { Metadata } from "next";
import { Ban, SearchX } from "lucide-react";
import { EstadoVacio } from "@/components/estado-vacio";
import { Badge } from "@/components/ui/badge";
import { SinPerfilDeOrganizacion, cargarContexto } from "../../contexto";
import { FormularioOferta } from "../../formulario-oferta";
import { COLUMNAS, ESTADOS } from "../../oferta";

export const metadata: Metadata = { title: "Editar oferta" };

const VOLVER = { href: "/organizacion/ofertas", texto: "Ver mis ofertas" };

export default async function Pagina({ params }: PageProps<"/organizacion/ofertas/[id]/editar">) {
  const { id } = await params;
  const { usuario, supabase, organizacion, carreras, habilidades } = await cargarContexto();
  // Solo las propias: la RLS deja leer las publicadas de otras, pero aquí no se editan.
  const { data: oferta } = await supabase
    .from("ofertas")
    .select(COLUMNAS)
    .eq("id", id)
    .eq("organizacion_id", usuario.id)
    .maybeSingle();

  return (
    <section className="mx-auto w-full max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Editar oferta</h1>
        {oferta && <Badge variant="secondary">{ESTADOS[oferta.estado]}</Badge>}
      </div>
      {!organizacion ? (
        <SinPerfilDeOrganizacion />
      ) : !oferta ? (
        <EstadoVacio
          icono={SearchX}
          titulo="No encontramos esta oferta"
          descripcion="Puede que no exista o que sea de otra organización."
          accion={VOLVER}
        />
      ) : oferta.estado === "despublicada" ? (
        <EstadoVacio
          icono={Ban}
          titulo="El admin despublicó esta oferta"
          descripcion="Ya no se puede editar. Si crees que es un error, escríbenos."
          accion={VOLVER}
        />
      ) : (
        <FormularioOferta
          // Si la oferta cambió desde la última visita, el formulario se monta de nuevo con los datos frescos.
          key={oferta.actualizado_en}
          organizacionId={usuario.id}
          verificada={organizacion.verificada}
          carreras={carreras}
          habilidades={habilidades}
          oferta={oferta}
        />
      )}
    </section>
  );
}
