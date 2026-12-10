/**
 * Datos y reglas de una oferta para el formulario de EM-13. Sin "use client": lo usan también las páginas.
 * Las reglas copian los check de la tabla ofertas (EM-2); la BD es la segunda barrera.
 */
import type { Enums, Tables, TablesUpdate } from "@/types/supabase";

export type TipoOferta = Enums<"tipo_oferta">;
export type Modalidad = Enums<"modalidad">;
export type EstadoOferta = Enums<"estado_oferta">;

export const TIPOS: Record<TipoOferta, string> = {
  practica_preprofesional: "Práctica preprofesional",
  practica_profesional: "Práctica profesional",
  voluntariado: "Voluntariado",
};

export const MODALIDADES: Record<Modalidad, string> = {
  presencial: "Presencial",
  remoto: "Remoto",
  hibrido: "Híbrido",
};

export const ESTADOS: Record<EstadoOferta, string> = {
  borrador: "Borrador",
  publicada: "Publicada",
  cerrada: "Cerrada",
  despublicada: "Despublicada por el admin",
};

/** Columnas que carga el formulario de edición. */
export const COLUMNAS =
  "id, estado, tipo, titulo, actividades, responsabilidades, carreras, ciclo_min, habilidades_obligatorias, habilidades_deseables, bloques, horas_semana, fecha_inicio, duracion_meses, modalidad, ubigeo, direccion, dias_presenciales, vacantes, fecha_limite, subvencion, beneficios, actualizado_en";

export type OfertaGuardada = Pick<
  Tables<"ofertas">,
  | "id" | "estado" | "tipo" | "titulo" | "actividades" | "responsabilidades" | "carreras" | "ciclo_min"
  | "habilidades_obligatorias" | "habilidades_deseables" | "bloques" | "horas_semana" | "fecha_inicio"
  | "duracion_meses" | "modalidad" | "ubigeo" | "direccion" | "dias_presenciales" | "vacantes" | "fecha_limite"
  | "subvencion" | "beneficios" | "actualizado_en"
>;

/** Lo que edita el formulario. Los números van como texto, igual que en los inputs. */
export type DatosOferta = {
  titulo: string;
  tipo: TipoOferta | "";
  carreras: string[];
  ciclo_min: string;
  habilidades_obligatorias: string[];
  habilidades_deseables: string[];
  actividades: string;
  responsabilidades: string;
  bloques: string[];
  horas_semana: string;
  fecha_inicio: string;
  duracion_meses: string;
  modalidad: Modalidad | "";
  ubigeo: string | null;
  direccion: string;
  dias_presenciales: string;
  vacantes: string;
  fecha_limite: string;
  subvencion: string;
  beneficios: string;
};

export type Errores = Partial<Record<keyof DatosOferta, string>>;

const texto = (v: string | number | null) => (v == null ? "" : String(v));

export function datosIniciales(o?: OfertaGuardada): DatosOferta {
  return {
    titulo: o?.titulo ?? "",
    tipo: o?.tipo ?? "",
    carreras: o?.carreras ?? [],
    ciclo_min: texto(o?.ciclo_min ?? 1),
    habilidades_obligatorias: o?.habilidades_obligatorias ?? [],
    habilidades_deseables: o?.habilidades_deseables ?? [],
    actividades: o?.actividades ?? "",
    responsabilidades: o?.responsabilidades ?? "",
    bloques: o?.bloques ?? [],
    horas_semana: texto(o?.horas_semana ?? null),
    fecha_inicio: o?.fecha_inicio ?? "",
    duracion_meses: texto(o?.duracion_meses ?? null),
    modalidad: o?.modalidad ?? "",
    ubigeo: o?.ubigeo ?? null,
    direccion: o?.direccion ?? "",
    dias_presenciales: texto(o?.dias_presenciales ?? null),
    vacantes: texto(o?.vacantes ?? 1),
    fecha_limite: o?.fecha_limite ?? "",
    subvencion: texto(o?.subvencion ?? null),
    beneficios: o?.beneficios ?? "",
  };
}

const fueraDeRango = (v: string, min: number, max: number) => {
  const n = Number(v);
  return v.trim() === "" || !Number.isInteger(n) || n < min || n > max;
};

/**
 * Errores por campo, en el orden del formulario (el primero recibe el foco).
 * Un borrador puede estar incompleto; para publicar, la oferta tiene que estar completa.
 * `hoy` va en formato AAAA-MM-DD.
 */
export function validar(d: DatosOferta, publicar: boolean, hoy: string): Errores {
  const e: Errores = {};
  const titulo = d.titulo.trim();
  const llena = (v: string) => (v ? true : !publicar);

  if (titulo.length < 5 || titulo.length > 140) e.titulo = "Escribe un título de 5 a 140 caracteres.";
  if (!llena(d.tipo)) e.tipo = "Elige el tipo de oferta.";
  if (fueraDeRango(d.ciclo_min, 1, 12)) e.ciclo_min = "El ciclo mínimo va de 1 a 12.";
  if (!llena(d.actividades.trim())) e.actividades = "Describe las actividades.";
  if (!llena(d.responsabilidades.trim())) e.responsabilidades = "Describe las responsabilidades.";
  if (publicar && d.bloques.length === 0) e.bloques = "Marca al menos una franja del horario.";
  if ((publicar || d.horas_semana) && fueraDeRango(d.horas_semana, 1, 48))
    e.horas_semana = "Indica las horas por semana, de 1 a 48.";
  if (!llena(d.fecha_inicio)) e.fecha_inicio = "Elige la fecha de inicio.";
  if ((publicar || d.duracion_meses) && fueraDeRango(d.duracion_meses, 1, 24))
    e.duracion_meses = "Indica la duración, de 1 a 24 meses.";
  if (!llena(d.modalidad)) e.modalidad = "Elige la modalidad.";
  if (d.modalidad && d.modalidad !== "remoto" && !d.ubigeo)
    e.ubigeo = "Elige la ubicación: es obligatoria si la oferta no es remota.";
  if (d.modalidad === "hibrido" && (publicar || d.dias_presenciales) && fueraDeRango(d.dias_presenciales, 1, 6))
    e.dias_presenciales = "Indica cuántos días a la semana son presenciales, de 1 a 6.";
  if (fueraDeRango(d.vacantes, 1, 999)) e.vacantes = "Indica al menos 1 vacante.";
  if (!llena(d.fecha_limite)) e.fecha_limite = "Elige la fecha límite para postular.";
  else if (publicar && d.fecha_limite < hoy) e.fecha_limite = "La fecha límite no puede ser anterior a hoy.";
  if (d.tipo !== "voluntariado") {
    const monto = Number(d.subvencion);
    if (d.subvencion.trim() === "" ? publicar && d.tipo !== "" : !(monto >= 0))
      e.subvencion = "Indica la subvención mensual en soles (0 o más).";
    else if (monto > 999999.99) e.subvencion = "La subvención no puede pasar de S/ 999 999,99."; // numeric(8,2) en la BD
  }
  return e;
}

const numero = (v: string) => (v.trim() === "" ? null : Number(v));
const textoONulo = (v: string) => v.trim() || null;

/** La fila para Supabase. Lo que no aplica a la modalidad o al tipo se guarda vacío. */
export function aFila(d: DatosOferta, estado: Exclude<EstadoOferta, "despublicada">) {
  const remota = d.modalidad === "remoto";
  return {
    estado,
    titulo: d.titulo.trim(),
    tipo: d.tipo || null,
    carreras: d.carreras,
    ciclo_min: Number(d.ciclo_min),
    habilidades_obligatorias: d.habilidades_obligatorias,
    habilidades_deseables: d.habilidades_deseables,
    actividades: textoONulo(d.actividades),
    responsabilidades: textoONulo(d.responsabilidades),
    bloques: d.bloques,
    horas_semana: numero(d.horas_semana),
    fecha_inicio: d.fecha_inicio || null,
    duracion_meses: numero(d.duracion_meses),
    modalidad: d.modalidad || null,
    ubigeo: remota ? null : d.ubigeo,
    direccion: remota ? null : textoONulo(d.direccion),
    dias_presenciales: d.modalidad === "hibrido" ? numero(d.dias_presenciales) : null,
    vacantes: Number(d.vacantes),
    fecha_limite: d.fecha_limite || null,
    subvencion: d.tipo === "voluntariado" ? null : numero(d.subvencion),
    beneficios: textoONulo(d.beneficios),
  } satisfies TablesUpdate<"ofertas">;
}
