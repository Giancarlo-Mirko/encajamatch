import { Construction } from "lucide-react";
import { EstadoVacio } from "@/components/estado-vacio";

/** Página vacía de EM-4. Cada ticket reemplaza la suya. */
export function EnConstruccion({ titulo, ticket }: { titulo: string; ticket: string }) {
  return (
    <section className="mx-auto w-full max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{titulo}</h1>
      <EstadoVacio icono={Construction} titulo="En construcción" descripcion={`Esta pantalla llega con ${ticket}.`} />
    </section>
  );
}
