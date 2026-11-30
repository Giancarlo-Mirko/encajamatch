import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

type Props = {
  icono: LucideIcon;
  titulo: string;
  descripcion?: string;
  accion?: { href: string; texto: string };
};

/** Patrón de estado vacío (docs/diseno.md §5): ícono, qué pasa y qué hacer. */
export function EstadoVacio({ icono: Icono, titulo, descripcion, accion }: Props) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed bg-card px-6 py-12 text-center">
      <Icono className="size-10 text-muted-foreground" aria-hidden />
      <h2 className="text-base font-semibold">{titulo}</h2>
      {descripcion && <p className="max-w-sm text-sm text-muted-foreground">{descripcion}</p>}
      {accion && (
        <Link href={accion.href} className={buttonVariants({ className: "mt-2 h-11 px-5" })}>
          {accion.texto}
        </Link>
      )}
    </div>
  );
}
