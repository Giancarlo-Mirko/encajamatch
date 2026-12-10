/**
 * Datos y reglas del perfil de estudiante (EM-10). Sin "use client": lo usa también la página.
 * Las reglas copian los check de la tabla estudiantes (EM-2); la BD es la segunda barrera.
 */
import type { Tables, TablesUpdate } from "@/types/supabase";
import type { Modalidad, TipoOferta } from "@/app/organizacion/ofertas/oferta";

export { MODALIDADES, TIPOS } from "@/app/organizacion/ofertas/oferta";

/** Columnas que edita el formulario. El CV es de EM-11. */
export const COLUMNAS =
  "carrera, ciclo, habilidades, tipos_buscados, modalidades, ubigeo, bloques, horas_disponibles, presentacion, visible_para_organizaciones";

export type PerfilGuardado = Pick<
  Tables<"estudiantes">,
  | "carrera" | "ciclo" | "habilidades" | "tipos_buscados" | "modalidades" | "ubigeo" | "bloques"
  | "horas_disponibles" | "presentacion" | "visible_para_organizaciones"
>;

/** Lo que edita el formulario. Los números van como texto, igual que en los inputs. */
export type DatosPerfil = {
  carrera: string;
  ciclo: string;
  habilidades: string[];
  tipos_buscados: TipoOferta[];
  modalidades: Modalidad[];
  ubigeo: string | null;
  bloques: string[];
  horas_disponibles: string;
  presentacion: string;
  visible_para_organizaciones: boolean;
};

export type Errores = Partial<Record<keyof DatosPerfil, string>>;

export function datosIniciales(p?: PerfilGuardado | null): DatosPerfil {
  return {
    carrera: p?.carrera ?? "",
    ciclo: p?.ciclo == null ? "" : String(p.ciclo),
    habilidades: p?.habilidades ?? [],
    tipos_buscados: p?.tipos_buscados ?? [],
    modalidades: p?.modalidades ?? [],
    ubigeo: p?.ubigeo ?? null,
    bloques: p?.bloques ?? [],
    horas_disponibles: p?.horas_disponibles == null ? "" : String(p.horas_disponibles),
    presentacion: p?.presentacion ?? "",
    visible_para_organizaciones: p?.visible_para_organizaciones ?? false,
  };
}

const fueraDeRango = (v: string, min: number, max: number) => {
  const n = Number(v);
  return v.trim() === "" || !Number.isInteger(n) || n < min || n > max;
};

/** Errores por campo, en el orden del formulario (el primero recibe el foco). */
export function validar(d: DatosPerfil): Errores {
  const e: Errores = {};
  if (!d.carrera) e.carrera = "Elige tu carrera.";
  if (fueraDeRango(d.ciclo, 1, 12)) e.ciclo = "Elige tu ciclo, de 1 a 12.";
  if (d.tipos_buscados.length === 0) e.tipos_buscados = "Elige al menos un tipo de oferta.";
  if (d.modalidades.length === 0) e.modalidades = "Elige al menos una modalidad.";
  if (d.bloques.length === 0) e.bloques = "Marca al menos una franja en tu disponibilidad.";
  if (d.horas_disponibles.trim() !== "" && fueraDeRango(d.horas_disponibles, 1, 48))
    e.horas_disponibles = "Indica las horas por semana, de 1 a 48.";
  return e;
}

/** La fila para Supabase. */
export function aFila(d: DatosPerfil) {
  return {
    carrera: d.carrera,
    ciclo: Number(d.ciclo),
    habilidades: d.habilidades,
    tipos_buscados: d.tipos_buscados,
    modalidades: d.modalidades,
    ubigeo: d.ubigeo,
    bloques: d.bloques,
    horas_disponibles: d.horas_disponibles.trim() === "" ? null : Number(d.horas_disponibles),
    presentacion: d.presentacion.trim() || null,
    visible_para_organizaciones: d.visible_para_organizaciones,
  } satisfies TablesUpdate<"estudiantes">;
}

/** Las seis partes que cuentan para EM-34, todas con el mismo peso. `campo` es el control al que lleva el enlace. */
export type Parte = { clave: string; texto: string; campo?: keyof DatosPerfil };

/**
 * Qué tan completo está el perfil guardado (EM-34). Pura: sin red ni BD.
 * Sin fila guardada faltan también los datos obligatorios (carrera, ciclo, tipos, modalidades y disponibilidad).
 */
export function completitud(d: DatosPerfil, guardado: boolean, tieneCv: boolean) {
  const partes: [boolean, Parte][] = [
    // La fila puede existir solo con el CV (si lo subió antes de llenar el perfil): no basta con que exista.
    [guardado && Object.keys(validar(d)).length === 0, { clave: "obligatorios", texto: "los datos obligatorios", campo: "carrera" }],
    [d.habilidades.length > 0, { clave: "habilidades", texto: "tus habilidades", campo: "habilidades" }],
    [d.ubigeo !== null, { clave: "ubigeo", texto: "tu ubicación", campo: "ubigeo" }],
    [d.horas_disponibles.trim() !== "", { clave: "horas", texto: "tus horas por semana", campo: "horas_disponibles" }],
    [d.presentacion.trim() !== "", { clave: "presentacion", texto: "tu presentación", campo: "presentacion" }],
    [tieneCv, { clave: "cv", texto: "tu CV" }],
  ];
  const faltan = partes.filter(([ok]) => !ok).map(([, parte]) => parte);
  return { porcentaje: Math.round(((partes.length - faltan.length) / partes.length) * 100), faltan };
}
