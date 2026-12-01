"use client";

import { useState } from "react";
import { Command as CommandPrimitive } from "cmdk";
import { X } from "lucide-react";
import { Command, CommandEmpty, CommandItem, CommandList } from "@/components/ui/command";

export type OpcionCatalogo = { slug: string; nombre: string };

type Props = {
  /** Va en el contenedor: cmdk le pone su propio id al input. */
  id: string;
  /** Nombre accesible del buscador (un <label htmlFor> externo no llega al input de cmdk). */
  etiqueta: string;
  opciones: OpcionCatalogo[];
  valor: string[];
  onChange: (slugs: string[]) => void;
  /** Slugs que no se ofrecen (por ejemplo, las habilidades que ya son obligatorias). */
  excluir?: string[];
  placeholder?: string;
  invalido?: boolean;
  descripcion?: string;
};

/** Minúsculas y sin tildes, para que "practica" encuentre "Práctica". */
const normalizar = (texto: string) =>
  texto.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

/**
 * Selección múltiple de un catálogo (carreras o habilidades) con búsqueda y chips.
 * Solo acepta valores del catálogo: no hay texto libre.
 */
export function SelectorCatalogo({
  id,
  etiqueta,
  opciones,
  valor,
  onChange,
  excluir = [],
  placeholder,
  invalido,
  descripcion,
}: Props) {
  const [texto, setTexto] = useState("");
  const nombres = new Map(opciones.map((o) => [o.slug, o.nombre]));
  const consulta = normalizar(texto);
  const resultados = consulta
    ? opciones
        .filter((o) => !valor.includes(o.slug) && !excluir.includes(o.slug))
        .filter((o) => normalizar(o.nombre).includes(consulta))
        .slice(0, 30)
    : [];

  return (
    <div id={id} className="space-y-2">
      {valor.length > 0 && (
        <ul className="flex flex-wrap gap-x-1" aria-label={`${etiqueta}: elegidas`}>
          {valor.map((slug) => (
            <li key={slug}>
              {/* El botón mide 44 px de alto para el dedo; el chip visible es más bajo. */}
              <button
                type="button"
                aria-label={`Quitar ${nombres.get(slug) ?? slug}`}
                onClick={() => onChange(valor.filter((s) => s !== slug))}
                className="group flex h-11 items-center outline-none"
              >
                <span className="flex h-8 items-center gap-1 rounded-full bg-secondary pr-2 pl-3 text-sm text-secondary-foreground group-hover:bg-secondary/80 group-focus-visible:ring-3 group-focus-visible:ring-ring/50">
                  {nombres.get(slug) ?? slug}
                  <X className="size-4" aria-hidden />
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <Command
        label={etiqueta}
        shouldFilter={false}
        className="rounded-lg border bg-card has-aria-invalid:border-destructive"
      >
        <CommandPrimitive.Input
          value={texto}
          onValueChange={setTexto}
          placeholder={placeholder}
          aria-invalid={invalido || undefined}
          aria-describedby={descripcion}
          className="h-11 w-full rounded-lg bg-transparent px-3 text-base outline-none placeholder:text-muted-foreground md:text-sm"
        />
        {consulta && (
          <CommandList>
            <CommandEmpty>No hay coincidencias en el catálogo.</CommandEmpty>
            {resultados.map((o) => (
              <CommandItem
                key={o.slug}
                value={o.slug}
                onSelect={() => {
                  onChange([...valor, o.slug]);
                  setTexto("");
                }}
                className="min-h-11 text-base md:text-sm"
              >
                {o.nombre}
              </CommandItem>
            ))}
          </CommandList>
        )}
      </Command>
    </div>
  );
}
