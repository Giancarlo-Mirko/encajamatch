"use client";

import { useEffect, useState } from "react";
import { CircleAlert, UserPen } from "lucide-react";
import { Postular } from "@/app/(publico)/ofertas/[id]/postular";
import { MODALIDADES, TIPOS } from "@/app/organizacion/ofertas/oferta";
import { EstadoVacio } from "@/components/estado-vacio";
import { TarjetaOferta } from "@/components/tarjeta-oferta";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ErrorApi, recomendaciones, type ResultadoOferta } from "@/lib/api";

type Estado =
  | { tipo: "cargando" }
  | { tipo: "sin-perfil" }
  | { tipo: "error"; mensaje: string }
  | { tipo: "listo"; resultados: ResultadoOferta[] };

type Props = { estudianteId: string; tieneCv: boolean; postuladas: string[] };

/** Pide las recomendaciones a Flask con la sesión del navegador. Vienen ordenadas por puntaje. */
export function ListaRecomendaciones({ estudianteId, tieneCv, postuladas }: Props) {
  const [estado, setEstado] = useState<Estado>({ tipo: "cargando" });
  const [intento, setIntento] = useState(0);

  useEffect(() => {
    let vigente = true;
    recomendaciones(20)
      .then(({ resultados }) => vigente && setEstado({ tipo: "listo", resultados }))
      .catch((e) => {
        if (!vigente) return;
        // 409: el perfil todavía no tiene embedding (Flask lo comprueba con embedding_estado).
        if (e instanceof ErrorApi && e.status === 409) return setEstado({ tipo: "sin-perfil" });
        setEstado({
          tipo: "error",
          mensaje: e instanceof ErrorApi ? e.message : "No pudimos cargar tus recomendaciones. Inténtalo de nuevo.",
        });
      });
    return () => {
      vigente = false;
    };
  }, [intento]);

  if (estado.tipo === "cargando") {
    return (
      <div className="grid gap-4 lg:grid-cols-2" aria-busy aria-label="Buscando ofertas para ti">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-80 rounded-xl" />
        ))}
      </div>
    );
  }

  if (estado.tipo === "sin-perfil") {
    return (
      <EstadoVacio
        icono={UserPen}
        titulo="Completa tu perfil para ver recomendaciones"
        descripcion="Con tu carrera, habilidades y horario buscamos las ofertas que mejor encajan contigo."
        accion={{ href: "/estudiante/perfil", texto: "Completar mi perfil" }}
      />
    );
  }

  if (estado.tipo === "error") {
    return (
      <div role="alert" className="flex flex-col items-center gap-3 rounded-xl border bg-card px-6 py-10 text-center">
        <CircleAlert className="size-10 text-destructive" aria-hidden />
        <p className="max-w-sm text-sm">{estado.mensaje}</p>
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
      </div>
    );
  }

  if (estado.resultados.length === 0) {
    return (
      <EstadoVacio
        icono={UserPen}
        titulo="Todavía no hay ofertas que encajen contigo"
        descripcion="Revisa tu horario, modalidades y tipos de oferta en tu perfil, o vuelve pronto."
        accion={{ href: "/estudiante/perfil", texto: "Revisar mi perfil" }}
      />
    );
  }

  return (
    <ul className="grid gap-4 lg:grid-cols-2">
      {estado.resultados.map((r) => (
        <li key={r.oferta_id}>
          <TarjetaOferta
            oferta={{
              id: r.oferta_id,
              titulo: r.titulo,
              organizacion: r.organizacion,
              verificada: r.organizacion_verificada,
              etiquetas: [TIPOS[r.tipo], MODALIDADES[r.modalidad], r.ubicacion, `${r.horas_semana} h por semana`].filter(
                (e): e is string => Boolean(e),
              ),
            }}
            match={r}
            acciones={
              <Postular
                estudianteId={estudianteId}
                ofertaId={r.oferta_id}
                titulo={r.titulo}
                tieneCv={tieneCv}
                yaPostulo={postuladas.includes(r.oferta_id)}
                vencida={false}
              />
            }
          />
        </li>
      ))}
    </ul>
  );
}
