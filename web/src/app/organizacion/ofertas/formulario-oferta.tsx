"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useLayoutEffect, useRef, useState, type FormEvent } from "react";
import type { PostgrestError } from "@supabase/supabase-js";
import { CircleAlert, TriangleAlert } from "lucide-react";
import { Campo, MensajeError, Opciones, Seccion } from "@/components/formulario";
import { GrillaBloques } from "@/components/grilla-bloques";
import { SelectorCatalogo, type OpcionCatalogo } from "@/components/selector-catalogo";
import { SelectorUbicacion } from "@/components/selector-ubicacion";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { regenerarEmbeddingOferta } from "@/lib/api";
import { crearClienteNavegador } from "@/lib/supabase/client";
import {
  MODALIDADES,
  TIPOS,
  aFila,
  datosIniciales,
  validar,
  type DatosOferta,
  type Errores,
  type OfertaGuardada,
} from "./oferta";

type Props = {
  organizacionId: string;
  verificada: boolean;
  carreras: OpcionCatalogo[];
  habilidades: OpcionCatalogo[];
  /** Sin oferta, el formulario crea una nueva. */
  oferta?: OfertaGuardada;
};

const PENDIENTE = "Cuenta pendiente de verificación";

/** Nunca muestra el error de Postgres: lo traduce a algo que la organización pueda resolver. */
function mensajeDeError(error: PostgrestError | null) {
  switch (error?.code) {
    case "42501":
      return `${PENDIENTE}: todavía no puedes publicar. Guarda la oferta como borrador.`;
    case "PGRST116":
      return "No encontramos esta oferta o ya no se puede editar.";
    case "23503":
      return "Completa el perfil de tu organización antes de crear ofertas.";
    case "23514":
    case "22003": // número fuera del rango de la columna
      return "Faltan datos obligatorios o hay un valor fuera de rango. Revisa el formulario.";
    default:
      return "No pudimos guardar la oferta. Revisa tu conexión e inténtalo de nuevo.";
  }
}

/** Hoy en Lima, en formato AAAA-MM-DD como los inputs de fecha (la BD también compara con Lima, EM-38). */
const hoy = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" });

/** Formulario de EM-13, para crear y para editar. Guarda directo en Supabase: la RLS lo protege. */
export function FormularioOferta({ organizacionId, verificada, carreras, habilidades, oferta }: Props) {
  const router = useRouter();
  const [d, setD] = useState(() => datosIniciales(oferta));
  const [id, setId] = useState(oferta?.id);
  const [errores, setErrores] = useState<Errores>({});
  const [mensaje, setMensaje] = useState<string>();
  const [pendiente, setPendiente] = useState(false);
  const [sinMatching, setSinMatching] = useState(false);
  // Next conserva ocultas otras páginas (<Activity>) y puede haber una copia de esta con los mismos ids.
  // Por eso las etiquetas envuelven su control (no usan htmlFor) y el foco se busca dentro del formulario.
  const prefijo = useId();
  const idDe = (nombre: string) => `${prefijo}${nombre}`;

  // Next también conserva el estado de la página oculta. Un alta ya guardada se deja vacía al salir,
  // para que la próxima "Nueva oferta" no edite la anterior. La edición se reinicia con su key (actualizado_en).
  const guardada = useRef(false);
  useLayoutEffect(
    () => () => {
      setPendiente(false);
      if (!oferta && guardada.current) {
        setD(datosIniciales());
        setId(undefined);
        setErrores({});
        setMensaje(undefined);
        setSinMatching(false);
      }
      guardada.current = false;
    },
    [oferta],
  );

  // Una oferta publicada (o cerrada) se edita sin cambiar su estado.
  const estadoGuardado =
    oferta?.estado === "publicada" ? "publicada" : oferta?.estado === "cerrada" ? "cerrada" : null;

  function cambiar<K extends keyof DatosOferta>(campo: K, valor: DatosOferta[K]) {
    setD((previos) => ({ ...previos, [campo]: valor }));
  }

  /** Props comunes de cada campo: id, error y su descripción accesible. */
  function campo(nombre: keyof DatosOferta) {
    return {
      id: idDe(nombre),
      // El nombre sale solo del texto de la etiqueta (sin el contenido de un textarea).
      "aria-labelledby": `${idDe(nombre)}-etiqueta`,
      "aria-invalid": errores[nombre] ? true : undefined,
      "aria-describedby": errores[nombre] ? `${idDe(nombre)}-error` : undefined,
    };
  }

  async function terminar(ofertaId: string, publicada: boolean) {
    if (publicada) {
      try {
        await regenerarEmbeddingOferta(ofertaId);
      } catch {
        setPendiente(false);
        setSinMatching(true);
        return;
      }
    }
    router.push("/organizacion/ofertas");
  }

  async function guardar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    const boton = (evento.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const estado = estadoGuardado ?? (boton?.value === "publicada" ? "publicada" : "borrador");

    const nuevos = validar(d, estado !== "borrador", hoy());
    setErrores(nuevos);
    setMensaje(undefined);
    const primero = Object.keys(nuevos)[0];
    if (primero) {
      // Se busca dentro de este formulario: puede haber una copia oculta de la página con los mismos ids.
      const el = evento.currentTarget.querySelector<HTMLElement>(`[id="${idDe(primero)}"]`);
      const control = el?.matches("input, textarea") ? el : el?.querySelector<HTMLElement>("input, textarea, button");
      (control ?? el)?.focus();
      return;
    }

    setPendiente(true);
    const supabase = crearClienteNavegador();
    const fila = aFila(d, estado);
    const { data, error } = id
      ? await supabase
          .from("ofertas")
          .update({ ...fila, actualizado_en: new Date().toISOString() })
          .eq("id", id)
          .select("id")
          .single()
      : await supabase
          .from("ofertas")
          .insert({ ...fila, organizacion_id: organizacionId })
          .select("id")
          .single();
    if (error || !data) {
      setPendiente(false);
      setMensaje(mensajeDeError(error));
      return;
    }
    setId(data.id);
    guardada.current = true;
    await terminar(data.id, estado === "publicada");
  }

  return (
    <form noValidate onSubmit={guardar} className="space-y-6">
      {!verificada && (
        <div
          id={idDe("aviso-verificacion")}
          className="flex gap-3 rounded-xl border border-aviso/40 bg-aviso/10 p-4 text-sm"
        >
          <TriangleAlert className="size-5 shrink-0 text-aviso" aria-hidden />
          <p>
            <strong className="block font-semibold">{PENDIENTE}</strong>
            Puedes guardar borradores. Podrás publicar cuando el admin verifique tu organización.
          </p>
        </div>
      )}

      <Seccion titulo="Tipo y título">
        <Campo id={idDe("titulo")} etiqueta="Título" error={errores.titulo}>
          <Input
            {...campo("titulo")}
            value={d.titulo}
            onChange={(e) => cambiar("titulo", e.target.value)}
            maxLength={140}
            placeholder="Por ejemplo: Practicante de análisis de datos"
            className="h-11 text-base"
          />
        </Campo>
        <Opciones
          id={idDe("tipo")}
          nombre="tipo"
          leyenda="Tipo de oferta"
          opciones={TIPOS}
          valor={d.tipo}
          onChange={(v) => cambiar("tipo", v)}
          error={errores.tipo}
          columnas="md:grid-cols-3"
        />
      </Seccion>

      <Seccion titulo="Perfil requerido">
        <Campo id={idDe("carreras")} etiqueta="Carreras" ayuda="Déjalo vacío si acepta cualquier carrera." combobox>
          <SelectorCatalogo
            id={idDe("carreras")}
            etiqueta="Carreras"
            opciones={carreras}
            valor={d.carreras}
            onChange={(v) => cambiar("carreras", v)}
            placeholder="Busca una carrera, por ejemplo Ingeniería"
            descripcion={`${idDe("carreras")}-ayuda`}
          />
        </Campo>
        <Campo id={idDe("ciclo_min")} etiqueta="Ciclo mínimo" error={errores.ciclo_min}>
          <Input
            {...campo("ciclo_min")}
            type="number"
            inputMode="numeric"
            min={1}
            max={12}
            value={d.ciclo_min}
            onChange={(e) => cambiar("ciclo_min", e.target.value)}
            className="h-11 max-w-32 text-base"
          />
        </Campo>
        <Campo id={idDe("habilidades_obligatorias")} etiqueta="Habilidades obligatorias" combobox>
          <SelectorCatalogo
            id={idDe("habilidades_obligatorias")}
            etiqueta="Habilidades obligatorias"
            opciones={habilidades}
            valor={d.habilidades_obligatorias}
            onChange={(v) => {
              cambiar("habilidades_obligatorias", v);
              cambiar("habilidades_deseables", d.habilidades_deseables.filter((s) => !v.includes(s)));
            }}
            placeholder="Busca una habilidad, por ejemplo Excel"
          />
        </Campo>
        <Campo id={idDe("habilidades_deseables")} etiqueta="Habilidades deseables" combobox>
          <SelectorCatalogo
            id={idDe("habilidades_deseables")}
            etiqueta="Habilidades deseables"
            opciones={habilidades}
            valor={d.habilidades_deseables}
            excluir={d.habilidades_obligatorias}
            onChange={(v) => cambiar("habilidades_deseables", v)}
            placeholder="Busca una habilidad"
          />
        </Campo>
      </Seccion>

      <Seccion titulo="Actividades y responsabilidades">
        <Campo id={idDe("actividades")} etiqueta="Actividades" error={errores.actividades}>
          <Textarea
            {...campo("actividades")}
            value={d.actividades}
            onChange={(e) => cambiar("actividades", e.target.value)}
            placeholder="Qué hará la persona en el día a día."
            className="min-h-28 text-base"
          />
        </Campo>
        <Campo id={idDe("responsabilidades")} etiqueta="Responsabilidades" error={errores.responsabilidades}>
          <Textarea
            {...campo("responsabilidades")}
            value={d.responsabilidades}
            onChange={(e) => cambiar("responsabilidades", e.target.value)}
            placeholder="De qué será responsable."
            className="min-h-28 text-base"
          />
        </Campo>
      </Seccion>

      <Seccion titulo="Horario">
        <div id={idDe("bloques")} tabIndex={-1} className="space-y-2 outline-none">
          <GrillaBloques etiqueta="Franjas de la oferta" valor={d.bloques} onChange={(v) => cambiar("bloques", v)} />
          <MensajeError id={`${idDe("bloques")}-error`} texto={errores.bloques} />
        </div>
        <div className="grid gap-5 sm:grid-cols-3">
          <Campo id={idDe("horas_semana")} etiqueta="Horas por semana" error={errores.horas_semana}>
            <Input
              {...campo("horas_semana")}
              type="number"
              inputMode="numeric"
              min={1}
              max={48}
              value={d.horas_semana}
              onChange={(e) => cambiar("horas_semana", e.target.value)}
              className="h-11 text-base"
            />
          </Campo>
          <Campo id={idDe("fecha_inicio")} etiqueta="Fecha de inicio" error={errores.fecha_inicio}>
            <Input
              {...campo("fecha_inicio")}
              type="date"
              value={d.fecha_inicio}
              onChange={(e) => cambiar("fecha_inicio", e.target.value)}
              className="h-11 text-base"
            />
          </Campo>
          <Campo id={idDe("duracion_meses")} etiqueta="Duración (meses)" error={errores.duracion_meses}>
            <Input
              {...campo("duracion_meses")}
              type="number"
              inputMode="numeric"
              min={1}
              max={24}
              value={d.duracion_meses}
              onChange={(e) => cambiar("duracion_meses", e.target.value)}
              className="h-11 text-base"
            />
          </Campo>
        </div>
      </Seccion>

      <Seccion titulo="Presencialidad">
        <Opciones
          id={idDe("modalidad")}
          nombre="modalidad"
          leyenda="Modalidad"
          opciones={MODALIDADES}
          valor={d.modalidad}
          onChange={(v) => cambiar("modalidad", v)}
          error={errores.modalidad}
          columnas="sm:grid-cols-3"
        />
        {d.modalidad && d.modalidad !== "remoto" && (
          <>
            <Campo id={idDe("ubigeo")} etiqueta="Ubicación" error={errores.ubigeo} combobox>
              <SelectorUbicacion id={idDe("ubigeo")} valor={d.ubigeo} onChange={(v) => cambiar("ubigeo", v)} />
            </Campo>
            <Campo id={idDe("direccion")} etiqueta="Dirección (opcional)">
              <Input
                {...campo("direccion")}
                value={d.direccion}
                onChange={(e) => cambiar("direccion", e.target.value)}
                className="h-11 text-base"
              />
            </Campo>
          </>
        )}
        {d.modalidad === "hibrido" && (
          <Campo id={idDe("dias_presenciales")} etiqueta="Días presenciales por semana" error={errores.dias_presenciales}>
            <Input
              {...campo("dias_presenciales")}
              type="number"
              inputMode="numeric"
              min={1}
              max={6}
              value={d.dias_presenciales}
              onChange={(e) => cambiar("dias_presenciales", e.target.value)}
              className="h-11 max-w-32 text-base"
            />
          </Campo>
        )}
      </Seccion>

      <Seccion titulo="Condiciones">
        <div className="grid gap-5 sm:grid-cols-2">
          <Campo id={idDe("vacantes")} etiqueta="Vacantes" error={errores.vacantes}>
            <Input
              {...campo("vacantes")}
              type="number"
              inputMode="numeric"
              min={1}
              value={d.vacantes}
              onChange={(e) => cambiar("vacantes", e.target.value)}
              className="h-11 text-base"
            />
          </Campo>
          <Campo id={idDe("fecha_limite")} etiqueta="Fecha límite para postular" error={errores.fecha_limite}>
            <Input
              {...campo("fecha_limite")}
              type="date"
              value={d.fecha_limite}
              onChange={(e) => cambiar("fecha_limite", e.target.value)}
              className="h-11 text-base"
            />
          </Campo>
        </div>
        {d.tipo !== "voluntariado" && (
          <Campo id={idDe("subvencion")} etiqueta="Subvención mensual (S/)" error={errores.subvencion}>
            <Input
              {...campo("subvencion")}
              type="number"
              inputMode="decimal"
              min={0}
              step="0.01"
              value={d.subvencion}
              onChange={(e) => cambiar("subvencion", e.target.value)}
              className="h-11 max-w-48 text-base"
            />
          </Campo>
        )}
        <Campo id={idDe("beneficios")} etiqueta="Beneficios (opcional)">
          <Textarea
            {...campo("beneficios")}
            value={d.beneficios}
            onChange={(e) => cambiar("beneficios", e.target.value)}
            placeholder="Por ejemplo: certificado, horario flexible, capacitaciones."
            className="min-h-20 text-base"
          />
        </Campo>
      </Seccion>

      <div aria-live="polite">
        {mensaje && (
          <p className="flex items-center gap-1.5 text-sm text-destructive">
            <CircleAlert className="size-4 shrink-0" aria-hidden />
            {mensaje}
          </p>
        )}
        {sinMatching && (
          <div className="space-y-3 rounded-xl border border-aviso/40 bg-aviso/10 p-4 text-sm">
            <p>La oferta se guardó, pero no pudimos actualizar el matching; reintenta.</p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button
                type="button"
                variant="outline"
                className="h-11"
                disabled={pendiente}
                onClick={() => {
                  setSinMatching(false);
                  setPendiente(true);
                  void terminar(id!, true);
                }}
              >
                Reintentar
              </Button>
              <Link href="/organizacion/ofertas" className={buttonVariants({ variant: "ghost", className: "h-11" })}>
                Ir a mis ofertas
              </Link>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
        {estadoGuardado ? (
          <Button type="submit" disabled={pendiente} className="h-11 sm:px-6">
            {pendiente ? "Guardando…" : "Guardar cambios"}
          </Button>
        ) : (
          <>
            <Button type="submit" name="estado" value="borrador" variant="outline" disabled={pendiente} className="h-11 sm:px-6">
              Guardar borrador
            </Button>
            <Button
              type="submit"
              name="estado"
              value="publicada"
              disabled={pendiente || !verificada}
              aria-describedby={verificada ? undefined : idDe("aviso-verificacion")}
              className="h-11 sm:px-6"
            >
              {pendiente ? "Guardando…" : "Publicar"}
            </Button>
          </>
        )}
      </div>
    </form>
  );
}
