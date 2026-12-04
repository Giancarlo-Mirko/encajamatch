"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { CircleAlert } from "lucide-react";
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

const ANCHO = "h-11 w-full sm:w-auto sm:px-6";

/** Llama a una RPC del admin (EM-2) y refresca la página. La RPC vuelve a comprobar que sea admin. */
function useAccion(rpc: "admin_verificar_organizacion" | "admin_despublicar_oferta", id: string) {
  const router = useRouter();
  const [error, setError] = useState<string>();
  const [pendiente, iniciar] = useTransition();
  const ejecutar = () =>
    iniciar(async () => {
      setError(undefined);
      const { error } = await crearClienteNavegador().rpc(rpc, { p_id: id });
      if (error) setError("No se pudo completar la acción. Inténtalo de nuevo.");
      else router.refresh();
    });
  return { error, pendiente, ejecutar };
}

export function Verificar({ id, nombre }: { id: string; nombre: string }) {
  const { error, pendiente, ejecutar } = useAccion("admin_verificar_organizacion", id);
  return (
    <div className="space-y-2">
      <Button type="button" className={ANCHO} disabled={pendiente} aria-label={`Verificar ${nombre}`} onClick={ejecutar}>
        {pendiente ? "Verificando…" : "Verificar"}
      </Button>
      <Fallo texto={error} />
    </div>
  );
}

export function Despublicar({ id, titulo }: { id: string; titulo: string }) {
  const { error, pendiente, ejecutar } = useAccion("admin_despublicar_oferta", id);
  return (
    <div className="space-y-2">
      <Dialog>
        <DialogTrigger
          render={<Button type="button" variant="outline" className={ANCHO} disabled={pendiente} aria-label={`Despublicar ${titulo}`} />}
        >
          {pendiente ? "Despublicando…" : "Despublicar"}
        </DialogTrigger>
        <DialogContent showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>¿Despublicar esta oferta?</DialogTitle>
            <DialogDescription>
              «{titulo}» dejará de verse en el listado y en las recomendaciones. La organización ya no podrá editarla.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <DialogClose render={<Button variant="outline" className="h-11" />}>Cancelar</DialogClose>
            <DialogClose render={<Button variant="destructive" className="h-11" onClick={ejecutar} />}>
              Sí, despublicar
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <Fallo texto={error} />
    </div>
  );
}

function Fallo({ texto }: { texto?: string }) {
  if (!texto) return null;
  return (
    <p role="alert" className="flex items-center gap-1.5 text-sm text-destructive">
      <CircleAlert className="size-4 shrink-0" aria-hidden />
      {texto}
    </p>
  );
}
