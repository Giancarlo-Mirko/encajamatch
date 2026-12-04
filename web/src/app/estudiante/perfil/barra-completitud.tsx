"use client";

import Link from "next/link";
import { cn } from "@/lib/utils";
import type { DatosPerfil, Parte } from "./perfil";

const ENLACE = "font-medium text-primary underline underline-offset-4";

type Props = {
  porcentaje: number;
  faltan: Parte[];
  /** Lleva el foco al campo que falta (el CV, en cambio, se sube en /estudiante/cv). */
  irA: (campo: keyof DatosPerfil) => void;
};

/** EM-34. El porcentaje va en texto, no solo en el color de la barra (rojo → ámbar → verde). */
export function BarraCompletitud({ porcentaje, faltan, irA }: Props) {
  const color = porcentaje === 100 ? "bg-exito" : porcentaje >= 50 ? "bg-aviso" : "bg-destructive";
  // "a, b y c", con cada parte como enlace.
  const partes = new Intl.ListFormat("es", { type: "conjunction" }).formatToParts(faltan.map((f) => f.clave));
  const porClave = new Map(faltan.map((f) => [f.clave, f]));

  return (
    <section aria-label="Qué tan completo está tu perfil" className="space-y-3 rounded-xl border bg-card p-4 md:p-6">
      <div
        role="progressbar"
        aria-label="Perfil completo"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={porcentaje}
        aria-valuetext={`${porcentaje} %`}
        className="h-2.5 overflow-hidden rounded-full bg-muted"
      >
        <div className={cn("h-full rounded-full transition-all", color)} style={{ width: `${porcentaje}%` }} />
      </div>
      {porcentaje === 100 ? (
        <p className="text-sm font-medium">Tu perfil está completo.</p>
      ) : (
        <p className="text-sm">
          <strong className="font-semibold">Tu perfil está al {porcentaje} %.</strong> Complétalo para recibir mejores
          recomendaciones. Te falta:{" "}
          {partes.map((p, i) => {
            const parte = p.type === "element" ? porClave.get(p.value) : undefined;
            if (!parte) return <span key={i}>{p.value}</span>;
            return parte.campo ? (
              <button key={i} type="button" className={ENLACE} onClick={() => irA(parte.campo!)}>
                {parte.texto}
              </button>
            ) : (
              <Link key={i} href="/estudiante/cv" className={ENLACE}>
                {parte.texto}
              </Link>
            );
          })}
          .
        </p>
      )}
    </section>
  );
}
