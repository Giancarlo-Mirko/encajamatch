"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Check, CircleAlert, Users } from "lucide-react";
import { EstadoVacio } from "@/components/estado-vacio";
import { AnilloPuntaje } from "@/components/tarjeta-oferta";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { candidatos, ErrorApi, type ResultadoCandidato } from "@/lib/api";

type Estado =
  | { tipo: "cargando" }
  | { tipo: "error"; mensaje: string; reintentar: boolean }
  | { tipo: "listo"; resultados: ResultadoCandidato[] };

/** Pide los candidatos a Flask con la sesión del navegador. Flask ya no devuelve CV ni correo. */
export function ListaCandidatos({ ofertaId }: { ofertaId: string }) {
  const [estado, setEstado] = useState<Estado>({ tipo: "cargando" });
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let vigente = true;
    candidatos(ofertaId, 20)
      .then(({ resultados }) => vigente && setEstado({ tipo: "listo", resultados }))
      .catch(
        (e) =>
          vigente &&
          setEstado({
            tipo: "error",
            mensaje: e instanceof ErrorApi ? e.message : "No pudimos cargar los candidatos. Inténtalo de nuevo.",
            // 409: la oferta venció o no está lista; reintentar no cambia nada.
            reintentar: !(e instanceof ErrorApi && e.status === 409),
          }),
      );
    return () => {
      vigente = false;
    };
  }, [ofertaId, intento]);

  if (estado.tipo === "cargando") {
    return (
      <div className="space-y-3" aria-busy aria-label="Buscando candidatos">
        <Skeleton className="h-40 rounded-xl" />
        <Skeleton className="h-40 rounded-xl" />
      </div>
    );
  }

  if (estado.tipo === "error") {
    return (
      <div role="alert" className="flex flex-col items-center gap-3 rounded-xl border bg-card px-6 py-10 text-center">
        <CircleAlert className="size-10 text-destructive" aria-hidden />
        <p className="max-w-sm text-sm">{estado.mensaje}</p>
        {!estado.reintentar ? (
          <Link href="/organizacion/ofertas" className={buttonVariants({ variant: "outline", className: "h-11 px-5" })}>
            Ver mis ofertas
          </Link>
        ) : (
          <Button
            variant="outline"
            className="h-11 px-5"
            onClick={() => {
              setEstado({ tipo: "cargando" });
              setIntento((n) => n + 1);
            }}
          >
            Reintentar
          </Button>
        )}
      </div>
    );
  }

  if (estado.resultados.length === 0) {
    return (
      <EstadoVacio
        icono={Users}
        titulo="Todavía no hay candidatos para esta oferta"
        descripcion="Aparecen cuando hay estudiantes visibles que cumplen los requisitos."
        accion={{ href: "/organizacion/ofertas", texto: "Ver mis ofertas" }}
      />
    );
  }

  return (
    <ul className="space-y-3">
      {estado.resultados.map((c) => {
        const coinciden = new Set(c.coincidentes);
        return (
          <li key={c.estudiante_id} aria-label={c.nombre} className="space-y-3 rounded-xl border bg-card p-4">
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1 space-y-0.5">
                <h2 className="font-semibold leading-snug">{c.nombre}</h2>
                {c.carrera && (
                  <p className="text-sm text-muted-foreground">
                    {c.carrera}
                    {c.ciclo && ` · ciclo ${c.ciclo}`}
                  </p>
                )}
                {c.postulo && <Badge className="mt-1 bg-exito text-[13px] text-white">Postuló</Badge>}
              </div>
              <AnilloPuntaje valor={c.puntaje} />
            </div>

            {c.habilidades.length > 0 && (
              <ul className="flex flex-wrap gap-1.5" aria-label="Habilidades">
                {c.habilidades.map((h) => (
                  <li key={h}>
                    {coinciden.has(h) ? (
                      <Badge className="text-[13px]">
                        <Check aria-hidden />
                        {h}
                        <span className="sr-only"> (la pide la oferta)</span>
                      </Badge>
                    ) : (
                      <Badge variant="secondary" className="text-[13px]">
                        {h}
                      </Badge>
                    )}
                  </li>
                ))}
              </ul>
            )}

            {c.explicacion && <p className="text-sm">{c.explicacion}</p>}

            {c.postulo && (
              <Link
                href={`/organizacion/ofertas/${ofertaId}/postulaciones`}
                className={buttonVariants({ variant: "outline", className: "h-11 w-full sm:w-auto" })}
              >
                Ver su postulación
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}
