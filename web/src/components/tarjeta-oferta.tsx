import Link from "next/link";
import type { ReactNode } from "react";
import { BadgeCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";

export type DatosTarjetaOferta = {
  id: string;
  titulo: string;
  organizacion: string;
  verificada: boolean;
  etiquetas: string[]; // tipo, modalidad, horario…
};

/** Puntaje de 0 a 100 y desglose de 0 a 1, como los devuelve /api/match (docs/arquitectura.md §7). */
export type PuntajeMatch = {
  puntaje: number;
  desglose: { similitud: number; obligatorias: number; horario: number; cercania: number };
  explicacion: string | null;
  faltantes: string[];
};

const NOMBRES_DESGLOSE: Record<keyof PuntajeMatch["desglose"], string> = {
  similitud: "Afinidad",
  obligatorias: "Obligatorias",
  horario: "Horario",
  cercania: "Cercanía",
};

type Props = { oferta: DatosTarjetaOferta; match?: PuntajeMatch; acciones?: ReactNode };

/** Patrón de tarjeta de oferta (docs/diseno.md §5), con o sin puntaje de match. */
export function TarjetaOferta({ oferta, match, acciones }: Props) {
  return (
    <article className="flex flex-col gap-3 rounded-xl border bg-card p-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-base font-semibold leading-snug">{oferta.titulo}</h3>
          <p className="mt-0.5 flex items-center gap-1 text-sm text-muted-foreground">
            {oferta.organizacion}
            {oferta.verificada && <BadgeCheck className="size-4 text-primary" aria-label="Organización verificada" />}
          </p>
        </div>
        {match && <AnilloPuntaje valor={match.puntaje} />}
      </div>

      {oferta.etiquetas.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label="Características">
          {oferta.etiquetas.map((e) => (
            <li key={e}>
              <Badge variant="secondary" className="text-[13px]">{e}</Badge>
            </li>
          ))}
        </ul>
      )}

      {match && (
        <>
          <DesgloseMatch desglose={match.desglose} />
          {match.explicacion && <p className="text-sm">{match.explicacion}</p>}
          {match.faltantes.length > 0 && (
            <p className="text-sm text-muted-foreground">Te falta: {match.faltantes.join(", ")}</p>
          )}
        </>
      )}

      <div className="mt-1 grid grid-cols-1 gap-2 sm:auto-cols-fr sm:grid-flow-col">
        {acciones}
        <Link href={`/ofertas/${oferta.id}`} className={buttonVariants({ variant: "outline", className: "h-11" })}>
          Ver detalle
        </Link>
      </div>
    </article>
  );
}

/** Las 4 barras del desglose del puntaje. */
export function DesgloseMatch({ desglose }: { desglose: PuntajeMatch["desglose"] }) {
  return (
    <dl className="space-y-1.5 text-[13px]">
      {(Object.keys(NOMBRES_DESGLOSE) as (keyof PuntajeMatch["desglose"])[]).map((clave) => {
        const pct = Math.round(desglose[clave] * 100);
        return (
          <div key={clave} className="grid grid-cols-[6rem_1fr_2.75rem] items-center gap-2">
            <dt>{NOMBRES_DESGLOSE[clave]}</dt>
            <dd className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
              <div className="h-full rounded-full bg-match" style={{ width: `${pct}%` }} />
            </dd>
            <dd className="text-right tabular-nums text-muted-foreground">{pct}%</dd>
          </div>
        );
      })}
    </dl>
  );
}

export function AnilloPuntaje({ valor }: { valor: number }) {
  return (
    <div
      role="img"
      aria-label={`Compatibilidad ${valor} de 100`}
      className="grid size-12 shrink-0 place-items-center rounded-full"
      style={{ background: `conic-gradient(var(--color-match) ${valor}%, var(--color-muted) 0)` }}
    >
      <span className="grid size-10 place-items-center rounded-full bg-card text-sm font-bold tabular-nums">
        {valor}
      </span>
    </div>
  );
}
