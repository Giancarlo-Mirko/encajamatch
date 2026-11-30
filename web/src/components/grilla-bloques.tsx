"use client";

import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

const DIAS = [
  ["lun", "L", "Lunes"],
  ["mar", "M", "Martes"],
  ["mie", "M", "Miércoles"],
  ["jue", "J", "Jueves"],
  ["vie", "V", "Viernes"],
  ["sab", "S", "Sábado"],
  ["dom", "D", "Domingo"],
] as const;

const FRANJAS = [
  ["manana", "Mañana"],
  ["tarde", "Tarde"],
  ["noche", "Noche"],
] as const;

/** Los 21 bloques en orden canónico: lun-manana, lun-tarde… (igual que bloques_validos en la BD). */
const ORDEN = DIAS.flatMap(([d]) => FRANJAS.map(([f]) => `${d}-${f}`));

type Props = {
  valor: string[];
  onChange?: (bloques: string[]) => void;
  soloLectura?: boolean;
  etiqueta?: string;
};

/**
 * Grilla de horario de 7 días × 3 franjas (docs/arquitectura.md §5).
 * Cada franja es una fila de 7 botones de 44 px como mínimo: entra a 360 px sin scroll.
 */
export function GrillaBloques({ valor, onChange, soloLectura = false, etiqueta = "Disponibilidad" }: Props) {
  const elegidos = new Set(valor);

  function alternar(bloque: string) {
    const nuevos = new Set(elegidos);
    if (nuevos.has(bloque)) nuevos.delete(bloque);
    else nuevos.add(bloque);
    onChange?.(ORDEN.filter((b) => nuevos.has(b)));
  }

  return (
    <div role="group" aria-label={etiqueta} className="space-y-3">
      <div className="grid grid-cols-7 gap-1 text-center text-[13px] text-muted-foreground" aria-hidden>
        {DIAS.map(([id, corto, largo]) => (
          <span key={id}>
            <span className="md:hidden">{corto}</span>
            <span className="hidden md:inline">{largo.slice(0, 3)}</span>
          </span>
        ))}
      </div>
      {FRANJAS.map(([franja, nombre]) => (
        <div key={franja} className="space-y-1">
          <p className="text-sm font-medium">{nombre}</p>
          <div className="grid grid-cols-7 gap-1">
            {DIAS.map(([dia, , largo]) => {
              const bloque = `${dia}-${franja}`;
              const activo = elegidos.has(bloque);
              const nombreBloque = `${largo} en la ${nombre.toLowerCase()}`;
              return soloLectura ? (
                <span
                  key={bloque}
                  role="img"
                  aria-label={`${nombreBloque}: ${activo ? "sí" : "no"}`}
                  className={cn("h-11 rounded-md border", activo ? "border-primary bg-primary" : "bg-muted")}
                />
              ) : (
                <button
                  key={bloque}
                  type="button"
                  aria-pressed={activo}
                  aria-label={nombreBloque}
                  onClick={() => alternar(bloque)}
                  className={cn(
                    "grid h-11 place-items-center rounded-md border outline-none transition-colors focus-visible:ring-3 focus-visible:ring-ring/50",
                    activo ? "border-primary bg-primary text-primary-foreground" : "bg-card hover:bg-muted",
                  )}
                >
                  {activo && <Check className="size-4" aria-hidden />}
                </button>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
