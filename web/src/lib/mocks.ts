/**
 * Respuestas de ejemplo de la API de IA. Son las mismas de docs/api/openapi.yaml:
 * si cambias una, cambia la otra. Las usa api.ts con NEXT_PUBLIC_USE_MOCKS=true
 * y los tests de Playwright (simularApi, EM-6). Datos ficticios.
 */
import type { RespuestaCandidatos, RespuestaProceso, RespuestaRecomendaciones } from "@/lib/api";

export const proceso: RespuestaProceso = { embedding_estado: "listo" };

export const recomendaciones: RespuestaRecomendaciones = {
  resultados: [
    {
      oferta_id: "00000000-0000-4000-b000-000000000001",
      titulo: "Practicante de análisis de datos",
      organizacion: "Empresa Datos Demo SAC",
      organizacion_verificada: true,
      tipo: "practica_preprofesional",
      modalidad: "remoto",
      ubicacion: null,
      horas_semana: 20,
      puntaje: 82,
      desglose: { similitud: 0.74, obligatorias: 1, horario: 0.67, cercania: 1 },
      faltantes: ["Power BI"],
      explicacion:
        "Coincides en 4 de 5 habilidades (Python, SQL, Excel y Git). Tu disponibilidad de tardes cubre el horario. Te falta Power BI.",
    },
    {
      oferta_id: "00000000-0000-4000-b000-000000000002",
      titulo: "Voluntariado en alfabetización digital",
      organizacion: "ONG Educa Ejemplo",
      organizacion_verificada: true,
      tipo: "voluntariado",
      modalidad: "hibrido",
      ubicacion: "Cayma, Arequipa, Arequipa",
      horas_semana: 6,
      puntaje: 54,
      desglose: { similitud: 0.41, obligatorias: 1, horario: 0.5, cercania: 0.4 },
      faltantes: [],
      explicacion: null,
    },
  ],
};

export const candidatos: RespuestaCandidatos = {
  resultados: [
    {
      estudiante_id: "00000000-0000-4000-a000-0000000000e1",
      nombre: "Lucía Quispe",
      carrera: "Ingeniería de Sistemas",
      ciclo: 8,
      habilidades: ["Python", "SQL", "Excel", "Git"],
      coincidentes: ["SQL", "Excel"],
      puntaje: 82,
      desglose: { similitud: 0.74, obligatorias: 1, horario: 0.67, cercania: 1 },
      explicacion: "Cubre las dos habilidades obligatorias y su disponibilidad de tardes coincide con el horario.",
      postulo: true,
    },
  ],
};
