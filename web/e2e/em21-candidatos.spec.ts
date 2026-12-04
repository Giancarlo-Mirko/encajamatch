/** EM-21 · Vista "Candidatos sugeridos". Un test por criterio de docs/backlog.md. */
import { expect, test } from "@playwright/test";
import { candidatos } from "../src/lib/mocks";
import { iniciarSesion, requiereSupabase, simularApi, sinScrollHorizontal } from "./utils";

test.beforeEach(requiereSupabase);

const OFERTA_ONG_EDUCA = "00000000-0000-4000-b000-000000000002"; // supabase/seed.sql
const RUTA = `/organizacion/ofertas/${OFERTA_ONG_EDUCA}/candidatos`;

const [postulante] = candidatos.resultados;
/** Uno que postuló (el ejemplo del contrato) y uno que no. */
const DOS_CANDIDATOS = {
  resultados: [
    postulante,
    {
      ...postulante,
      estudiante_id: "00000000-0000-4000-a000-0000000000f1",
      nombre: "Ana Torres Ejemplo",
      puntaje: 64,
      postulo: false,
    },
  ],
};

test("Si la organización no es dueña de la oferta, no puede ver la página (403 o 404)", async ({ page }) => {
  let pidioCandidatos = false;
  await page.route("**/api/match/**", (route) => {
    pidioCandidatos = true;
    return route.abort();
  });
  await iniciarSesion(page, "organizacionPendiente");
  await page.goto(RUTA);
  await expect(page.getByRole("heading", { name: "No encontramos esta oferta" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Candidatos sugeridos" })).toHaveCount(0);
  expect(pidioCandidatos, "no se piden los candidatos de una oferta ajena").toBe(false);
});

test("Un candidato que no postuló no muestra su CV ni datos de contacto", async ({ page }) => {
  await simularApi(page, { status: 200, body: DOS_CANDIDATOS });
  await iniciarSesion(page, "organizacion");
  await page.goto(RUTA);

  const noPostulo = page.getByRole("listitem", { name: "Ana Torres Ejemplo" });
  await expect(noPostulo.getByRole("heading", { name: "Ana Torres Ejemplo" })).toBeVisible();
  await expect(noPostulo.getByText("Ingeniería de Sistemas · ciclo 8")).toBeVisible();
  await expect(noPostulo.getByRole("img", { name: "Compatibilidad 64 de 100" })).toBeVisible();
  await expect(noPostulo.getByText(postulante.explicacion!)).toBeVisible();
  // Las habilidades que pide la oferta se distinguen también para lectores de pantalla.
  await expect(noPostulo.getByRole("listitem").filter({ hasText: "(la pide la oferta)" })).toHaveText(
    postulante.coincidentes.map((h) => `${h} (la pide la oferta)`),
  );
  // Ni CV, ni correo, ni marca o enlace de postulación.
  await expect(noPostulo.getByText("Postuló")).toHaveCount(0);
  await expect(noPostulo.getByRole("link")).toHaveCount(0);
  await expect(noPostulo.getByRole("button")).toHaveCount(0);
  await expect(noPostulo).not.toContainText("@");
  await expect(noPostulo).not.toContainText(/\bCV\b/);

  // El que sí postuló lleva la marca y enlaza a sus postulaciones (EM-23), donde está el CV.
  const postulo = page.getByRole("listitem", { name: postulante.nombre });
  await expect(postulo.getByText("Postuló", { exact: true })).toBeVisible();
  await expect(postulo.getByRole("link", { name: "Ver su postulación" })).toHaveAttribute(
    "href",
    `/organizacion/ofertas/${OFERTA_ONG_EDUCA}/postulaciones`,
  );
});

test("Se puede usar a 360 px", async ({ page }) => {
  await simularApi(page, { status: 200, body: DOS_CANDIDATOS });
  await iniciarSesion(page, "organizacion");
  await page.goto(RUTA);
  const enlace = page.getByRole("link", { name: "Ver su postulación" });
  await expect(enlace).toBeVisible();
  await sinScrollHorizontal(page);
  const caja = await enlace.boundingBox();
  expect(caja!.height, "objetivo táctil de 44 px como mínimo").toBeGreaterThanOrEqual(44);
});
