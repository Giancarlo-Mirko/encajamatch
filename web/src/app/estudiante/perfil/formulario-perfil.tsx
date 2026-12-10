"use client";

import Link from "next/link";
import { useId, useRef, useState, type FormEvent } from "react";
import { CircleAlert, CircleCheck } from "lucide-react";
import { Campo, Casillas, MensajeError, Seccion } from "@/components/formulario";
import { GrillaBloques } from "@/components/grilla-bloques";
import { SelectorCatalogo, type OpcionCatalogo } from "@/components/selector-catalogo";
import { SelectorUbicacion } from "@/components/selector-ubicacion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { regenerarEmbeddingEstudiante } from "@/lib/api";
import { crearClienteNavegador } from "@/lib/supabase/client";
import { BarraCompletitud } from "./barra-completitud";
import {
  MODALIDADES,
  TIPOS,
  aFila,
  completitud,
  datosIniciales,
  validar,
  type DatosPerfil,
  type Errores,
  type PerfilGuardado,
} from "./perfil";

type Props = {
  estudianteId: string;
  carreras: OpcionCatalogo[];
  habilidades: OpcionCatalogo[];
  /** Sin perfil, el formulario sale vacío y al guardar crea la fila. */
  perfil: PerfilGuardado | null;
  /** Para la barra de EM-34: el CV se sube en otra página. */
  tieneCv: boolean;
};

/** Formulario de EM-10. Guarda directo en Supabase (la RLS lo protege) y luego regenera el embedding. */
export function FormularioPerfil({ estudianteId, carreras, habilidades, perfil, tieneCv }: Props) {
  const [d, setD] = useState(() => datosIniciales(perfil));
  // Lo último guardado: la barra de EM-34 cuenta lo que ya está en la BD, no lo que se está escribiendo.
  const [guardados, setGuardados] = useState(() => datosIniciales(perfil));
  const formulario = useRef<HTMLFormElement>(null);
  const [existe, setExiste] = useState(perfil !== null);
  const [errores, setErrores] = useState<Errores>({});
  const [mensaje, setMensaje] = useState<string>();
  const [guardado, setGuardado] = useState(false);
  const [pendiente, setPendiente] = useState(false);
  const [sinRecomendaciones, setSinRecomendaciones] = useState(false);
  const prefijo = useId();
  const idDe = (nombre: string) => `${prefijo}${nombre}`;

  function cambiar<K extends keyof DatosPerfil>(campo: K, valor: DatosPerfil[K]) {
    setD((previos) => ({ ...previos, [campo]: valor }));
    setGuardado(false);
  }

  /** Props comunes de cada campo: id, error y su descripción accesible. */
  function campo(nombre: keyof DatosPerfil) {
    return {
      id: idDe(nombre),
      "aria-labelledby": `${idDe(nombre)}-etiqueta`,
      "aria-invalid": errores[nombre] ? true : undefined,
      "aria-describedby": errores[nombre] ? `${idDe(nombre)}-error` : undefined,
    };
  }

  /** Lleva el foco a un campo. Se busca dentro de este formulario: puede haber una copia oculta de la página con los mismos ids. */
  function enfocar(nombre: keyof DatosPerfil) {
    const el = formulario.current?.querySelector<HTMLElement>(`[id="${idDe(nombre)}"]`);
    const control = el?.matches("input, select, textarea")
      ? el
      : el?.querySelector<HTMLElement>("input, select, textarea, button");
    (control ?? el)?.scrollIntoView({ block: "center" });
    (control ?? el)?.focus();
  }

  /** El perfil ya está guardado: falta que la IA lo vuelva a leer. Si falla, se puede reintentar. */
  async function actualizarRecomendaciones() {
    setPendiente(true);
    setSinRecomendaciones(false);
    try {
      await regenerarEmbeddingEstudiante();
      setGuardado(true);
    } catch {
      setSinRecomendaciones(true);
    }
    setPendiente(false);
  }

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const nuevos = validar(d);
    setErrores(nuevos);
    setMensaje(undefined);
    setGuardado(false);
    setSinRecomendaciones(false);
    const primero = Object.keys(nuevos)[0] as keyof DatosPerfil | undefined;
    if (primero) {
      enfocar(primero);
      return;
    }

    setPendiente(true);
    // No es upsert: el upsert pide permiso de UPDATE sobre `id`, y los permisos por columna (EM-2) no lo dan.
    const tabla = crearClienteNavegador().from("estudiantes");
    let { error } = existe
      ? await tabla.update(aFila(d)).eq("id", estudianteId)
      : await tabla.insert({ id: estudianteId, ...aFila(d) });
    // Next conserva esta página oculta (Activity): si la fila se creó después al subir el CV, `existe` quedó viejo.
    if (error?.code === "23505") ({ error } = await tabla.update(aFila(d)).eq("id", estudianteId));
    if (!error) {
      setExiste(true);
      setGuardados(d);
    }
    if (error) {
      setPendiente(false);
      setMensaje(
        error.code === "23514"
          ? "Hay un valor fuera de rango. Revisa el formulario."
          : "No pudimos guardar tu perfil. Revisa tu conexión e inténtalo de nuevo.",
      );
      return;
    }
    await actualizarRecomendaciones();
  }

  return (
    <form ref={formulario} noValidate onSubmit={guardar} className="space-y-6">
      <BarraCompletitud {...completitud(guardados, existe, tieneCv)} irA={enfocar} />

      <Seccion titulo="Académico">
        <div className="grid gap-5 sm:grid-cols-[1fr_10rem]">
          <Campo id={idDe("carrera")} etiqueta="Carrera" error={errores.carrera}>
            <select
              {...campo("carrera")}
              value={d.carrera}
              onChange={(e) => cambiar("carrera", e.target.value)}
              className={SELECT}
            >
              <option value="">Elige tu carrera</option>
              {carreras.map((c) => (
                <option key={c.slug} value={c.slug}>
                  {c.nombre}
                </option>
              ))}
            </select>
          </Campo>
          <Campo id={idDe("ciclo")} etiqueta="Ciclo" error={errores.ciclo}>
            <select {...campo("ciclo")} value={d.ciclo} onChange={(e) => cambiar("ciclo", e.target.value)} className={SELECT}>
              <option value="">Elige</option>
              {Array.from({ length: 12 }, (_, i) => String(i + 1)).map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </Campo>
        </div>
      </Seccion>

      <Seccion titulo="Habilidades">
        <Campo id={idDe("habilidades")} etiqueta="Habilidades" ayuda="Búscalas y elige las del catálogo." combobox>
          <SelectorCatalogo
            id={idDe("habilidades")}
            etiqueta="Habilidades"
            opciones={habilidades}
            valor={d.habilidades}
            onChange={(v) => cambiar("habilidades", v)}
            placeholder="Busca una habilidad, por ejemplo Excel"
            descripcion={`${idDe("habilidades")}-ayuda`}
          />
        </Campo>
      </Seccion>

      <Seccion titulo="Qué buscas">
        <Casillas
          id={idDe("tipos_buscados")}
          nombre="tipos_buscados"
          leyenda="Tipos de oferta"
          opciones={TIPOS}
          valor={d.tipos_buscados}
          onChange={(v) => cambiar("tipos_buscados", v)}
          error={errores.tipos_buscados}
          columnas="md:grid-cols-3"
        />
        <Casillas
          id={idDe("modalidades")}
          nombre="modalidades"
          leyenda="Modalidades"
          opciones={MODALIDADES}
          valor={d.modalidades}
          onChange={(v) => cambiar("modalidades", v)}
          error={errores.modalidades}
          columnas="sm:grid-cols-3"
        />
      </Seccion>

      <Seccion titulo="Ubicación">
        <Campo id={idDe("ubigeo")} etiqueta="Ubicación" ayuda="El distrito donde vives." combobox>
          <SelectorUbicacion id={idDe("ubigeo")} valor={d.ubigeo} onChange={(v) => cambiar("ubigeo", v)} />
        </Campo>
      </Seccion>

      <Seccion titulo="Disponibilidad">
        <div id={idDe("bloques")} tabIndex={-1} className="space-y-2 outline-none">
          <GrillaBloques etiqueta="Tu disponibilidad" valor={d.bloques} onChange={(v) => cambiar("bloques", v)} />
          <MensajeError id={`${idDe("bloques")}-error`} texto={errores.bloques} />
        </div>
        <Campo id={idDe("horas_disponibles")} etiqueta="Horas por semana" error={errores.horas_disponibles}>
          <Input
            {...campo("horas_disponibles")}
            type="number"
            inputMode="numeric"
            min={1}
            max={48}
            value={d.horas_disponibles}
            onChange={(e) => cambiar("horas_disponibles", e.target.value)}
            className="h-11 max-w-32 text-base"
          />
        </Campo>
      </Seccion>

      <Seccion titulo="Sobre ti">
        <Campo id={idDe("presentacion")} etiqueta="Presentación" ayuda="Hasta 500 caracteres.">
          <Textarea
            {...campo("presentacion")}
            value={d.presentacion}
            onChange={(e) => cambiar("presentacion", e.target.value)}
            maxLength={500}
            placeholder="Qué te interesa y qué te gustaría aprender."
            className="min-h-28 text-base"
          />
        </Campo>
      </Seccion>

      <Seccion titulo="Visibilidad">
        {/* Texto C de docs/consentimientos.md. Desmarcada por defecto. */}
        <div className="space-y-2">
          <label className="flex cursor-pointer items-start gap-3 text-sm">
            <input
              type="checkbox"
              checked={d.visible_para_organizaciones}
              onChange={(e) => cambiar("visible_para_organizaciones", e.target.checked)}
              className="mt-0.5 size-5 shrink-0 accent-primary"
            />
            <span>
              Quiero aparecer como candidato sugerido. Las organizaciones verificadas verán mi nombre, carrera, ciclo y
              habilidades, pero no mi CV ni mi correo.
            </span>
          </label>
          <p className="pl-8 text-sm text-muted-foreground">
            Es opcional y no cambia tus recomendaciones. Puedes desactivarlo cuando quieras.{" "}
            <Link href="/privacidad#visibilidad" className="font-medium text-primary underline-offset-4 hover:underline">
              Más información
            </Link>
          </p>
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
        {sinRecomendaciones && (
          <div className="space-y-3 rounded-xl border border-aviso/40 bg-aviso/10 p-4 text-sm">
            <p>Tu perfil se guardó. No pudimos actualizar tus recomendaciones; reintenta.</p>
            <Button
              type="button"
              variant="outline"
              className="h-11 w-full sm:w-auto"
              disabled={pendiente}
              onClick={() => void actualizarRecomendaciones()}
            >
              Reintentar
            </Button>
          </div>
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

/** Select nativo con el mismo aspecto que Input: en el móvil abre el selector del sistema. */
const SELECT =
  "h-11 w-full rounded-lg border border-input bg-transparent px-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:bg-input/30";
