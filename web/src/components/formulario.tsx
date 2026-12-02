import type { ReactNode } from "react";
import { CircleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * Piezas de los formularios largos (oferta de EM-13 y perfil de EM-10).
 * Next conserva ocultas otras páginas (<Activity>) y puede haber una copia del formulario con los mismos ids:
 * por eso cada control va dentro de su <label> y el nombre accesible sale del texto de la etiqueta.
 */

export function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="space-y-5 rounded-xl border bg-card p-4 md:p-6">
      <h2 className="text-lg font-semibold">{titulo}</h2>
      {children}
    </section>
  );
}

/**
 * Etiqueta, control, ayuda y error. El control va dentro del <label>: así la asociación no depende
 * del id, que puede repetirse en la copia oculta de la página que conserva Next.
 */
export function Campo({
  id,
  etiqueta,
  ayuda,
  error,
  combobox,
  children,
}: {
  id: string;
  etiqueta: string;
  ayuda?: string;
  error?: string;
  /** Selector de cmdk: el input toma su nombre de la prop `etiqueta` del selector, no de este texto. */
  combobox?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      {combobox ? (
        <>
          <p className="text-sm leading-none font-medium" aria-hidden>
            {etiqueta}
          </p>
          {children}
        </>
      ) : (
        <label className="block space-y-1.5">
          <span id={`${id}-etiqueta`} className="block text-sm leading-none font-medium">
            {etiqueta}
          </span>
          {children}
        </label>
      )}
      {ayuda && (
        <p id={`${id}-ayuda`} className="text-sm text-muted-foreground">
          {ayuda}
        </p>
      )}
      <MensajeError id={`${id}-error`} texto={error} />
    </div>
  );
}

export function MensajeError({ id, texto }: { id: string; texto?: string }) {
  if (!texto) return null;
  return (
    <p id={id} className="flex items-center gap-1.5 text-sm text-destructive">
      <CircleAlert className="size-4 shrink-0" aria-hidden />
      {texto}
    </p>
  );
}

const TARJETA =
  "flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border bg-card px-3 py-2 text-sm font-medium transition-colors has-checked:border-primary has-checked:bg-secondary has-focus-visible:ring-3 has-focus-visible:ring-ring/50";

type PropsGrupo<T extends string> = {
  /** Va en el primer control: sirve para llevarle el foco cuando hay un error. */
  id: string;
  nombre: string;
  leyenda: string;
  opciones: Record<T, string>;
  error?: string;
  columnas: string;
};

/** Grupo de opciones grandes con controles nativos. El error va debajo y lo anuncia el fieldset. */
function Grupo<T extends string>({
  id,
  leyenda,
  opciones,
  error,
  columnas,
  control,
}: PropsGrupo<T> & { control: (clave: T, id: string | undefined) => ReactNode }) {
  const entradas = Object.entries(opciones) as [T, string][];
  return (
    <fieldset
      className="space-y-2"
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? `${id}-error` : undefined}
    >
      <legend className="mb-2 text-sm font-medium">{leyenda}</legend>
      <div className={cn("grid gap-2", columnas)}>
        {entradas.map(([clave, texto], i) => (
          <label key={clave} className={TARJETA}>
            {control(clave, i === 0 ? id : undefined)}
            {texto}
          </label>
        ))}
      </div>
      <MensajeError id={`${id}-error`} texto={error} />
    </fieldset>
  );
}

/** Una sola opción (radios), como el rol en el registro (EM-9). */
export function Opciones<T extends string>({
  valor,
  onChange,
  ...props
}: PropsGrupo<T> & { valor: T | ""; onChange: (valor: T) => void }) {
  return (
    <Grupo
      {...props}
      control={(clave, id) => (
        <input
          type="radio"
          id={id}
          name={props.nombre}
          value={clave}
          checked={valor === clave}
          onChange={() => onChange(clave)}
          className="size-5 shrink-0 accent-primary"
        />
      )}
    />
  );
}

/** Varias opciones (casillas). Devuelve las elegidas en el orden de `opciones`. */
export function Casillas<T extends string>({
  valor,
  onChange,
  ...props
}: PropsGrupo<T> & { valor: T[]; onChange: (valor: T[]) => void }) {
  const orden = Object.keys(props.opciones) as T[];
  return (
    <Grupo
      {...props}
      control={(clave, id) => (
        <input
          type="checkbox"
          id={id}
          name={props.nombre}
          value={clave}
          checked={valor.includes(clave)}
          onChange={(e) =>
            onChange(orden.filter((o) => (o === clave ? e.target.checked : valor.includes(o))))
          }
          className="size-5 shrink-0 accent-primary"
        />
      )}
    />
  );
}
