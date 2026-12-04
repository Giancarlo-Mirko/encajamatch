"use client";

import { useRouter } from "next/navigation";
import { useId, useState, type FormEvent } from "react";
import { CircleAlert, CircleCheck } from "lucide-react";
import { Campo, MensajeError, Opciones, Seccion } from "@/components/formulario";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { crearClienteNavegador } from "@/lib/supabase/client";
import type { Enums, Tables } from "@/types/supabase";

type TipoOrganizacion = Enums<"tipo_organizacion">;
const TIPOS: Record<TipoOrganizacion, string> = { empresa: "Empresa", ong: "ONG" };

type Guardada = Pick<Tables<"organizaciones">, "nombre" | "tipo" | "ruc" | "descripcion" | "compromiso_datos_en">;
type Datos = { nombre: string; tipo: TipoOrganizacion | ""; ruc: string; descripcion: string; compromiso: boolean };
type Errores = Partial<Record<keyof Datos, string>>;

/** Las reglas copian los check de la tabla organizaciones (EM-2); la BD es la segunda barrera. */
function validar(d: Datos): Errores {
  const e: Errores = {};
  const nombre = d.nombre.trim().length;
  if (nombre < 2 || nombre > 160) e.nombre = "Escribe el nombre de tu organización, de 2 a 160 caracteres.";
  if (!d.tipo) e.tipo = "Elige si es una empresa o una ONG.";
  if (d.ruc.trim() && !/^\d{11}$/.test(d.ruc.trim())) e.ruc = "El RUC tiene 11 dígitos.";
  if (!d.compromiso) e.compromiso = "Para guardar tu perfil, acepta el compromiso de uso de datos.";
  return e;
}

type Props = {
  organizacionId: string;
  nombreDelRegistro: string;
  /** Sin fila, el formulario sale vacío y al guardar la crea. */
  organizacion: Guardada | null;
};

/** Formulario de EM-12. Guarda directo en Supabase: la RLS y los permisos por columna de EM-2 lo protegen. */
export function FormularioOrganizacion({ organizacionId, nombreDelRegistro, organizacion }: Props) {
  const router = useRouter();
  const [d, setD] = useState<Datos>(() => ({
    nombre: organizacion?.nombre ?? nombreDelRegistro,
    tipo: organizacion?.tipo ?? "",
    ruc: organizacion?.ruc ?? "",
    descripcion: organizacion?.descripcion ?? "",
    // Refleja el compromiso ya aceptado. Sin perfil, la casilla nunca viene marcada (docs/consentimientos.md).
    compromiso: Boolean(organizacion?.compromiso_datos_en),
  }));
  const [aceptadoEn, setAceptadoEn] = useState(organizacion?.compromiso_datos_en ?? null);
  const [existe, setExiste] = useState(organizacion !== null);
  const [errores, setErrores] = useState<Errores>({});
  const [mensaje, setMensaje] = useState<string>();
  const [guardado, setGuardado] = useState(false);
  const [pendiente, setPendiente] = useState(false);
  const prefijo = useId();
  const idDe = (nombre: string) => `${prefijo}${nombre}`;

  function cambiar<K extends keyof Datos>(campo: K, valor: Datos[K]) {
    setD((previos) => ({ ...previos, [campo]: valor }));
    setGuardado(false);
  }

  function campo(nombre: keyof Datos) {
    return {
      id: idDe(nombre),
      "aria-labelledby": `${idDe(nombre)}-etiqueta`,
      "aria-invalid": errores[nombre] ? true : undefined,
      "aria-describedby": errores[nombre] ? `${idDe(nombre)}-error` : undefined,
    };
  }

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const nuevos = validar(d);
    setErrores(nuevos);
    setMensaje(undefined);
    setGuardado(false);
    const primero = Object.keys(nuevos)[0];
    if (primero) {
      // Se busca dentro de este formulario: puede haber una copia oculta de la página con los mismos ids.
      const el = evento.currentTarget.querySelector<HTMLElement>(`[id="${idDe(primero)}"]`);
      el?.focus();
      return;
    }

    setPendiente(true);
    // La fecha del compromiso es la de la primera aceptación; si ya estaba aceptado, no cambia.
    const compromisoEn = aceptadoEn ?? new Date().toISOString();
    const fila = {
      nombre: d.nombre.trim(),
      tipo: d.tipo as TipoOrganizacion,
      ruc: d.ruc.trim() || null,
      descripcion: d.descripcion.trim() || null,
      compromiso_datos_en: compromisoEn,
    };
    // No es upsert: el upsert pide permiso de UPDATE sobre `id`, y los permisos por columna (EM-2) no lo dan.
    const tabla = crearClienteNavegador().from("organizaciones");
    const { error } = existe
      ? await tabla.update(fila).eq("id", organizacionId)
      : await tabla.insert({ id: organizacionId, ...fila });
    setPendiente(false);
    if (error) {
      setMensaje(
        error.code === "23514"
          ? "Hay un dato con un formato no válido. Revisa el formulario."
          : "No pudimos guardar tu perfil. Revisa tu conexión e inténtalo de nuevo.",
      );
      return;
    }
    setExiste(true);
    setAceptadoEn(compromisoEn);
    setGuardado(true);
    // "Mis ofertas" y "Nueva oferta" dependen de que exista la fila: que no muestren lo de antes.
    router.refresh();
  }

  return (
    <form noValidate onSubmit={guardar} className="space-y-6">
      <Seccion titulo="Datos de la organización">
        <Campo id={idDe("nombre")} etiqueta="Nombre" error={errores.nombre}>
          <Input
            {...campo("nombre")}
            value={d.nombre}
            onChange={(e) => cambiar("nombre", e.target.value)}
            maxLength={160}
            autoComplete="organization"
            className="h-11 text-base"
          />
        </Campo>
        <Opciones
          id={idDe("tipo")}
          nombre="tipo"
          leyenda="Tipo"
          opciones={TIPOS}
          valor={d.tipo}
          onChange={(v) => cambiar("tipo", v)}
          error={errores.tipo}
          columnas="grid-cols-2"
        />
        <Campo id={idDe("ruc")} etiqueta="RUC (opcional)" ayuda="11 dígitos, sin espacios." error={errores.ruc}>
          <Input
            {...campo("ruc")}
            aria-describedby={errores.ruc ? `${idDe("ruc")}-error` : `${idDe("ruc")}-ayuda`}
            inputMode="numeric"
            maxLength={11}
            value={d.ruc}
            onChange={(e) => cambiar("ruc", e.target.value)}
            className="h-11 max-w-48 text-base"
          />
        </Campo>
        <Campo id={idDe("descripcion")} etiqueta="Descripción (opcional)" ayuda="Qué hace tu organización. Hasta 2000 caracteres.">
          <Textarea
            {...campo("descripcion")}
            value={d.descripcion}
            onChange={(e) => cambiar("descripcion", e.target.value)}
            maxLength={2000}
            className="min-h-28 text-base"
          />
        </Campo>
      </Seccion>

      <Seccion titulo="Uso de datos">
        {/* Texto D de docs/consentimientos.md, tal cual. Obligatorio para guardar. */}
        <div className="space-y-2">
          <label className="flex cursor-pointer items-start gap-3 text-sm">
            <input
              id={idDe("compromiso")}
              type="checkbox"
              checked={d.compromiso}
              onChange={(e) => cambiar("compromiso", e.target.checked)}
              aria-invalid={errores.compromiso ? true : undefined}
              aria-describedby={errores.compromiso ? `${idDe("compromiso")}-error` : undefined}
              className="mt-0.5 size-5 shrink-0 accent-primary"
            />
            <span>
              Me comprometo a usar los datos de los postulantes solo para evaluar sus postulaciones a nuestras ofertas, a
              no compartirlos con terceros y a no conservarlos fuera de EncajaMatch más tiempo del necesario para el
              proceso de selección.
            </span>
          </label>
          <MensajeError id={`${idDe("compromiso")}-error`} texto={errores.compromiso} />
        </div>
      </Seccion>

      <div aria-live="polite">
        {mensaje && (
          <p className="flex items-center gap-1.5 text-sm text-destructive">
            <CircleAlert className="size-4 shrink-0" aria-hidden />
            {mensaje}
          </p>
        )}
        {guardado && (
          <p className="flex items-center gap-1.5 text-sm text-primary">
            <CircleCheck className="size-4 shrink-0" aria-hidden />
            Perfil guardado.
          </p>
        )}
      </div>

      <div className="flex sm:justify-end">
        <Button type="submit" disabled={pendiente} className="h-11 w-full sm:w-auto sm:px-6">
          {pendiente ? "Guardando…" : "Guardar perfil"}
        </Button>
      </div>
    </form>
  );
}
