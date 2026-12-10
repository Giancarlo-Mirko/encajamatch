"use client";

import Link from "next/link";
import { useState } from "react";
import { CircleAlert, CircleCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { crearClienteNavegador } from "@/lib/supabase/client";

const ANCHO = "h-11 w-full sm:w-auto sm:px-8";

type Props = { estudianteId: string; ofertaId: string; titulo: string; tieneCv: boolean; yaPostulo: boolean; vencida: boolean };

/**
 * EM-22. Postula con confirmación. La RLS de EM-2 es la barrera real (CV subido, oferta publicada y
 * vigente) y el `unique (estudiante_id, oferta_id)` impide postular dos veces.
 */
export function Postular({ estudianteId, ofertaId, titulo, tieneCv, yaPostulo, vencida }: Props) {
  const [postulado, setPostulado] = useState(yaPostulo);
  const [enviada, setEnviada] = useState(false);
  const [error, setError] = useState<string>();
  const [ocupado, setOcupado] = useState(false);

  if (postulado) {
    return (
      <div className="space-y-2">
        <Button type="button" disabled className={ANCHO}>
          Ya postulaste
        </Button>
        <p className="text-sm text-muted-foreground">
          {enviada && (
            <>
              <CircleCheck className="mr-1.5 inline size-4 align-text-bottom text-exito" aria-hidden />
              Enviamos tu postulación.{" "}
            </>
          )}
          <Link href="/estudiante/postulaciones" className="font-medium text-primary underline-offset-4 hover:underline">
            Ver mis postulaciones
          </Link>
        </p>
      </div>
    );
  }
  if (vencida) {
    return (
      <Button type="button" disabled className={ANCHO}>
        Postulaciones cerradas
      </Button>
    );
  }
  if (!tieneCv) {
    return (
      <div className="space-y-2">
        <Button type="button" disabled className={ANCHO}>
          Postular
        </Button>
        <p className="text-sm">
          <Link href="/estudiante/cv" className="font-medium text-primary underline underline-offset-4">
            Sube tu CV para postular
          </Link>
        </p>
      </div>
    );
  }

  async function postular() {
    setOcupado(true);
    setError(undefined);
    const { error } = await crearClienteNavegador()
      .from("postulaciones")
      .insert({ estudiante_id: estudianteId, oferta_id: ofertaId });
    setOcupado(false);
    // 23505: ya existía (por ejemplo, postuló en otra pestaña). Para el estudiante es lo mismo.
    if (!error || error.code === "23505") {
      setEnviada(!error);
      setPostulado(true);
      return;
    }
    setError(
      error.code === "42501"
        ? "No pudimos enviar tu postulación: la oferta ya cerró o ya no tienes un CV subido. Recarga la página."
        : "No pudimos enviar tu postulación. Revisa tu conexión e inténtalo de nuevo.",
    );
  }

  return (
    <div className="space-y-2">
      <Dialog>
        <DialogTrigger render={<Button type="button" className={ANCHO} disabled={ocupado} />}>
          {ocupado ? "Enviando…" : "Postular"}
        </DialogTrigger>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>¿Postular a esta oferta?</DialogTitle>
            <DialogDescription>
              Enviaremos tu postulación a «{titulo}». La organización verá tu perfil y tu CV.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" className="h-11" />}>Cancelar</DialogClose>
            <DialogClose render={<Button className="h-11" onClick={() => void postular()} />}>Sí, postular</DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {error && (
        <p role="alert" className="flex items-center gap-1.5 text-sm text-destructive">
          <CircleAlert className="size-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}
    </div>
  );
}
