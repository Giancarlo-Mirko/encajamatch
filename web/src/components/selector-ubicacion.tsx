"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Command as CommandPrimitive } from "cmdk";
import { MapPin } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandItem, CommandList } from "@/components/ui/command";
import { crearClienteNavegador } from "@/lib/supabase/client";

type Ubigeo = { codigo: string; distrito: string; provincia: string; departamento: string };

const COLUMNAS = "codigo, distrito, provincia, departamento";

export function etiquetaUbigeo(u: Ubigeo) {
  return `${u.distrito}, ${u.provincia}, ${u.departamento}`;
}

/** Igual que la columna ubigeos.busqueda: minúsculas, sin tildes y solo letras, números y espacios. */
function normalizar(texto: string) {
  return texto
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, "")
    .trim();
}

type Props = { id?: string; etiqueta?: string; valor: string | null; onChange: (codigo: string | null) => void };

/**
 * Buscador único de distritos de todo el Perú (docs/arquitectura.md §9). Devuelve el código UBIGEO.
 * cmdk le pone su propio id al input, así que un <label htmlFor> externo no lo nombra: el nombre
 * accesible es `etiqueta`. El `id` va en el contenedor (sirve para llevar el foco al campo).
 */
export function SelectorUbicacion({ id, etiqueta = "Ubicación", valor, onChange }: Props) {
  const supabase = useMemo(() => crearClienteNavegador(), []);
  const [elegido, setElegido] = useState<Ubigeo | null>(null);
  const [texto, setTexto] = useState("");
  const [resultados, setResultados] = useState<Ubigeo[]>([]);
  const temporizador = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Si llega un código ya guardado, busca su nombre para mostrarlo.
  useEffect(() => {
    if (!valor || elegido?.codigo === valor) return;
    supabase
      .from("ubigeos")
      .select(COLUMNAS)
      .eq("codigo", valor)
      .single()
      .then(({ data }) => {
        if (data) setElegido(data as Ubigeo);
      });
  }, [valor, elegido?.codigo, supabase]);

  function buscar(nuevoTexto: string) {
    setTexto(nuevoTexto);
    clearTimeout(temporizador.current);
    const consulta = normalizar(nuevoTexto);
    if (consulta.length < 2) {
      setResultados([]);
      return;
    }
    temporizador.current = setTimeout(async () => {
      const { data } = await supabase
        .from("ubigeos")
        .select(COLUMNAS)
        .ilike("busqueda", `%${consulta}%`)
        .order("distrito")
        .limit(20);
      setResultados((data ?? []) as Ubigeo[]);
    }, 250);
  }

  function elegir(u: Ubigeo) {
    setElegido(u);
    setTexto("");
    setResultados([]);
    onChange(u.codigo);
  }

  if (elegido && elegido.codigo === valor) {
    return (
      <div id={id} className="flex items-center justify-between gap-3 rounded-lg border bg-card px-3 py-2">
        <span className="flex min-w-0 items-center gap-2 text-base">
          <MapPin className="size-4 shrink-0 text-muted-foreground" aria-hidden />
          <span className="truncate">{etiquetaUbigeo(elegido)}</span>
        </span>
        <Button
          type="button"
          variant="outline"
          className="h-11 shrink-0 px-3"
          onClick={() => {
            setElegido(null);
            onChange(null);
          }}
        >
          Cambiar
        </Button>
      </div>
    );
  }

  return (
    <Command id={id} label={etiqueta} shouldFilter={false} className="rounded-lg border bg-card">
      <CommandPrimitive.Input
        value={texto}
        onValueChange={buscar}
        placeholder="Escribe tu distrito, por ejemplo Cayma"
        className="h-11 w-full rounded-lg bg-transparent px-3 text-base outline-none placeholder:text-muted-foreground md:text-sm"
      />
      {normalizar(texto).length >= 2 && (
        <CommandList>
          <CommandEmpty>No encontramos ese distrito.</CommandEmpty>
          {resultados.map((u) => (
            <CommandItem key={u.codigo} value={u.codigo} onSelect={() => elegir(u)} className="min-h-11 text-base">
              {etiquetaUbigeo(u)}
            </CommandItem>
          ))}
        </CommandList>
      )}
    </Command>
  );
}
