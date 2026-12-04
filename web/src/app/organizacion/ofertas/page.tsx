import type { Metadata } from "next";
import Link from "next/link";
import { Briefcase, CirclePlus } from "lucide-react";
import { EstadoVacio } from "@/components/estado-vacio";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { exigirRol } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { SinPerfilDeOrganizacion } from "./contexto";
import { ESTADOS, TIPOS } from "./oferta";

export const metadata: Metadata = { title: "Mis ofertas" };

/** "2026-12-15" → "15 dic. 2026". La fecha no tiene hora: se formatea en UTC para no correr el día. */
const fecha = (iso: string) =>
  new Date(iso).toLocaleDateString("es-PE", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export default async function Pagina() {
  const usuario = await exigirRol("organizacion");
  const supabase = await crearClienteServidor();
  const [{ data: organizacion }, { data: ofertas }] = await Promise.all([
    supabase.from("organizaciones").select("id").eq("id", usuario.id).maybeSingle(),
    supabase
      .from("ofertas")
      .select("id, titulo, estado, tipo, fecha_limite, postulaciones(count)") // la RLS solo cuenta las de ofertas propias
      .eq("organizacion_id", usuario.id)
      .order("actualizado_en", { ascending: false }),
  ]);

  return (
    <section className="mx-auto w-full max-w-3xl space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Mis ofertas</h1>
        {organizacion && ofertas?.length ? (
          <Link href="/organizacion/ofertas/nueva" className={buttonVariants({ className: "h-11 px-4" })}>
            <CirclePlus className="size-5" aria-hidden />
            Nueva oferta
          </Link>
        ) : null}
      </div>

      {!organizacion ? (
        <SinPerfilDeOrganizacion />
      ) : !ofertas?.length ? (
        <EstadoVacio
          icono={Briefcase}
          titulo="Aún no tienes ofertas"
          descripcion="Crea tu primera oferta. Puedes guardarla como borrador y publicarla después."
          accion={{ href: "/organizacion/ofertas/nueva", texto: "Crear oferta" }}
        />
      ) : (
        <ul className="space-y-3">
          {ofertas.map((o) => (
            <li key={o.id} className="flex flex-col gap-3 rounded-xl border bg-card p-4">
              <div className="min-w-0 space-y-1.5">
                <h2 className="text-base font-semibold leading-snug">{o.titulo}</h2>
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
                  <Badge variant={o.estado === "publicada" ? "default" : "secondary"}>{ESTADOS[o.estado]}</Badge>
                  {o.tipo && <span>{TIPOS[o.tipo]}</span>}
                  {o.fecha_limite && <span>Postulaciones hasta el {fecha(o.fecha_limite)}</span>}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {o.estado !== "borrador" && (
                  <Accion
                    href={`/organizacion/ofertas/${o.id}/postulaciones`}
                    texto={`Postulantes (${o.postulaciones[0]?.count ?? 0})`}
                    etiqueta={`Postulantes (${o.postulaciones[0]?.count ?? 0}) de ${o.titulo}`}
                  />
                )}
                {o.estado === "publicada" && (
                  <Accion
                    href={`/organizacion/ofertas/${o.id}/candidatos`}
                    texto="Candidatos"
                    etiqueta={`Candidatos de ${o.titulo}`}
                  />
                )}
                {o.estado !== "despublicada" && (
                  <Accion href={`/organizacion/ofertas/${o.id}/editar`} texto="Editar" etiqueta={`Editar ${o.titulo}`} />
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Enlace de 44 px. La etiqueta empieza con el texto visible y suma el título, para distinguir una oferta de otra. */
function Accion({ href, texto, etiqueta }: { href: string; texto: string; etiqueta: string }) {
  return (
    <Link
      href={href}
      aria-label={etiqueta}
      className={buttonVariants({ variant: "outline", className: "h-11 flex-1 px-5 sm:flex-none" })}
    >
      {texto}
    </Link>
  );
}
