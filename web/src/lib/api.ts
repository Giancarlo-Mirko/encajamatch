/**
 * ÚNICO punto de llamada a la API de IA (Flask). Contrato: docs/api/openapi.yaml.
 * Úsalo desde Client Components: toma el token de la sesión de Supabase del navegador.
 */
import * as mocks from "@/lib/mocks";
import { crearClienteNavegador } from "@/lib/supabase/client";

// ───────────── Tipos del contrato ─────────────
export type EstadoEmbedding = "pendiente" | "listo" | "error";
export type RespuestaProceso = { embedding_estado: EstadoEmbedding };

export type Desglose = { similitud: number; obligatorias: number; horario: number; cercania: number };

export type ResultadoOferta = {
  oferta_id: string;
  titulo: string;
  organizacion: string;
  organizacion_verificada: boolean;
  tipo: "practica_preprofesional" | "practica_profesional" | "voluntariado";
  modalidad: "presencial" | "remoto" | "hibrido";
  ubicacion: string | null;
  horas_semana: number;
  puntaje: number;
  desglose: Desglose;
  faltantes: string[];
  explicacion: string | null;
};
export type RespuestaRecomendaciones = { resultados: ResultadoOferta[] };

export type ResultadoCandidato = {
  estudiante_id: string;
  nombre: string;
  carrera: string | null;
  ciclo: number | null;
  habilidades: string[];
  coincidentes: string[];
  puntaje: number;
  desglose: Desglose;
  explicacion: string | null;
  postulo: boolean;
};
export type RespuestaCandidatos = { resultados: ResultadoCandidato[] };

/** Error de la API con su código HTTP y el mensaje para el usuario que manda Flask. */
export class ErrorApi extends Error {
  constructor(
    public readonly status: number,
    mensaje: string,
  ) {
    super(mensaje);
    this.name = "ErrorApi";
  }
}

// ───────────── Llamada base ─────────────
const USAR_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS === "true";
const BASE = process.env.NEXT_PUBLIC_API_URL ?? "";

async function llamar<T>(metodo: "GET" | "POST", ruta: string, mock: T): Promise<T> {
  if (USAR_MOCKS) return structuredClone(mock);

  const { data } = await crearClienteNavegador().auth.getSession();
  const token = data.session?.access_token;

  let respuesta: Response;
  try {
    respuesta = await fetch(`${BASE}/api${ruta}`, {
      method: metodo,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    });
  } catch {
    throw new ErrorApi(0, "No pudimos conectar con el servicio. Revisa tu conexión y reintenta.");
  }

  const cuerpo = await respuesta.json().catch(() => ({}));
  if (!respuesta.ok) {
    throw new ErrorApi(respuesta.status, cuerpo?.error ?? "Algo salió mal. Reintenta en unos minutos.");
  }
  return cuerpo as T;
}

// ───────────── Endpoints ─────────────
export const procesarCv = () => llamar<RespuestaProceso>("POST", "/cv/procesar", mocks.proceso);

export const regenerarEmbeddingEstudiante = () =>
  llamar<RespuestaProceso>("POST", "/embeddings/estudiante", mocks.proceso);

export const regenerarEmbeddingOferta = (ofertaId: string) =>
  llamar<RespuestaProceso>("POST", `/embeddings/ofertas/${encodeURIComponent(ofertaId)}`, mocks.proceso);

export const recomendaciones = (limite = 20) =>
  llamar<RespuestaRecomendaciones>("GET", `/match/estudiante?limite=${limite}`, mocks.recomendaciones);

export const candidatos = (ofertaId: string, limite = 20) =>
  llamar<RespuestaCandidatos>("GET", `/match/ofertas/${encodeURIComponent(ofertaId)}?limite=${limite}`, mocks.candidatos);
