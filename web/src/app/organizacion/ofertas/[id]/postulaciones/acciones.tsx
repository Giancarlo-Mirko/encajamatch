"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CircleAlert, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { crearClienteNavegador } from "@/lib/supabase/client";
import type { Enums } from "@/types/supabase";

type Estado = Enums<"estado_postulacion">;

/** Los únicos pasos válidos: enviada → en_revision → aceptada | rechazada. Los estados finales no tienen botones. */
const SIGUIENTES: Record<Estado, { estado: Estado; texto: string; variante: "default" | "outline" }[]> = {
  enviada: [{ estado: "en_revision", texto: "Pasar a revisión", variante: "default" }],
  en_revision: [
    { estado: "aceptada", texto: "Aceptar", variante: "default" },
    { estado: "rechazada", texto: "Rechazar", variante: "outline" },
  ],
  aceptada: [],
  rechazada: [],
};

/** Caducidad de la URL firmada del CV, en segundos (criterio de EM-23: 60 como máximo). */
const CADUCIDAD_CV = 60;

const BOTON = "h-11 flex-1 sm:flex-none sm:px-5";

type Props = { id: string; estado: Estado; cvPath: string | null; nombre: string };

/** EM-23. "Ver CV" y los cambios de estado de una postulación. La RLS de EM-2 limita todo a las ofertas propias. */
export function Acciones({ id, estado, cvPath, nombre }: Props) {
  const router = useRouter();
  const [pendiente, iniciar] = useTransition();
  const [error, setError] = useState<string>();

  async function verCv(ruta: string) {
    setError(undefined);
    // Se abre antes del await: si no, el navegador lo toma como una ventana emergente y la bloquea.
    const ventana = window.open("", "_blank");
    const { data, error } = await crearClienteNavegador().storage.from("cvs").createSignedUrl(ruta, CADUCIDAD_CV);
    if (error || !data) {
      ventana?.close();
      setError("No pudimos abrir el CV. Inténtalo de nuevo.");
      return;
    }
    if (ventana) {
      ventana.opener = null;
      ventana.location.href = data.signedUrl;
    } else window.location.assign(data.signedUrl);
  }

  function cambiar(siguiente: Estado) {
    setError(undefined);
    iniciar(async () => {
      // El filtro por el estado actual evita saltarse un paso si otra pestaña ya lo cambió.
      const { data, error } = await crearClienteNavegador()
        .from("postulaciones")
        .update({ estado: siguiente })
        .eq("id", id)
        .eq("estado", estado)
        .select("id");
      if (error) setError("No pudimos guardar el cambio. Revisa tu conexión e inténtalo de nuevo.");
      else if (!data.length) setError("Esta postulación ya había cambiado. Te mostramos su estado actual.");
      router.refresh();
    });
  }

  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {cvPath && (
          <Button
            type="button"
            variant="outline"
            className={BOTON}
            aria-label={`Ver CV de ${nombre}`}
            onClick={() => void verCv(cvPath)}
          >
            <FileText className="size-4" aria-hidden />
            Ver CV
          </Button>
        )}
        {SIGUIENTES[estado].map((s) => (
          <Button
            key={s.estado}
            type="button"
            variant={s.variante}
            className={BOTON}
            disabled={pendiente}
            onClick={() => cambiar(s.estado)}
          >
            {s.texto}
          </Button>
        ))}
      </div>
      {error && (
        <p role="alert" className="flex items-center gap-1.5 text-sm text-destructive">
          <CircleAlert className="size-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}
    </div>
  );
}
