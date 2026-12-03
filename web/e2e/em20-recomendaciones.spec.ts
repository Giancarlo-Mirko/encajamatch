/** EM-20 · Vista "Ofertas recomendadas". Un test por criterio de docs/backlog.md. */
import { expect, test } from "@playwright/test";
import { recomendaciones } from "../src/lib/mocks";
import { iniciarSesion, registrarEstudiante, requiereSupabase, simularApi, sinScrollHorizontal } from "./utils";

test.beforeEach(requiereSupabase);

const RUTA = "/estudiante/recomendaciones";
const [primera, segunda] = recomendaciones.resultados;

test("Con mocks, la lista aparece ordenada por puntaje", async ({ page }) => {
  await simularApi(page);
  await iniciarSesion(page, "estudiante");
  await page.goto(RUTA);

  const titulos = page.getByRole("listitem").getByRole("heading", { level: 3 });
  await expect(titulos).toHaveText([primera.titulo, segunda.titulo]);
  await expect(page.getByRole("img", { name: /^Compatibilidad \d+ de 100$/ })).toHaveText(["82", "54"]);

  // La primera trae todo: anillo, 4 barras, explicación, lo que falta y los botones.
  const tarjeta = page.getByRole("article").filter({ has: page.getByRole("heading", { name: primera.titulo }) });
  for (const barra of ["Afinidad", "Obligatorias", "Horario", "Cercanía"]) {
    await expect(tarjeta.getByRole("term").filter({ hasText: barra })).toBeVisible();
  }
  await expect(tarjeta.getByText(primera.explicacion!)).toBeVisible();
  await expect(tarjeta.getByText("Te falta: Power BI")).toBeVisible();
  await expect(tarjeta.getByRole("link", { name: "Ver detalle" })).toHaveAttribute("href", `/ofertas/${primera.oferta_id}`);
});

test("Si `explicacion` es `null`, la tarjeta se ve completa, sin huecos", async ({ page }) => {
  await simularApi(page);
  await iniciarSesion(page, "estudiante");
  await page.goto(RUTA);

  const tarjeta = page.getByRole("article").filter({ has: page.getByRole("heading", { name: segunda.titulo }) });
  await expect(tarjeta.getByRole("img", { name: "Compatibilidad 54 de 100" })).toBeVisible();
  await expect(tarjeta.getByRole("term")).toHaveCount(4);
  await expect(tarjeta.getByRole("link", { name: "Ver detalle" })).toBeVisible();
  await expect(tarjeta.getByRole("button", { name: /Postular|Ya postulaste|Postulaciones cerradas/ })).toBeVisible();
  // Sin explicación ni faltantes: no queda ningún párrafo vacío.
  await expect(tarjeta.getByText("Te falta")).toHaveCount(0);
  const vacios = await tarjeta.getByRole("paragraph").evaluateAll((ps) => ps.filter((p) => !p.textContent?.trim()).length);
  expect(vacios, "párrafos vacíos en la tarjeta").toBe(0);
});

test("Si el perfil está incompleto (sin embedding), se muestra \"Completa tu perfil para ver recomendaciones\" con un enlace al perfil", async ({
  page,
}) => {
  // Flask responde 409 mientras el perfil no tiene embedding (docs/api/openapi.yaml).
  await simularApi(page, { status: 409, body: { error: "Completa tu perfil para ver recomendaciones." } });
  await registrarEstudiante(page);
  await page.goto(RUTA);

  await expect(page.getByRole("heading", { name: "Completa tu perfil para ver recomendaciones" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Completar mi perfil" })).toHaveAttribute("href", "/estudiante/perfil");
});

test("Una columna a 360 px", async ({ page }) => {
  test.skip(test.info().project.name !== "movil", "El criterio es solo para 360 px; en escritorio van dos columnas.");
  await simularApi(page);
  await iniciarSesion(page, "estudiante");
  await page.goto(RUTA);

  const tarjetas = page.getByRole("article");
  await expect(tarjetas).toHaveCount(2);
  const [a, b] = [await tarjetas.nth(0).boundingBox(), await tarjetas.nth(1).boundingBox()];
  expect(b!.x, "las tarjetas están una debajo de la otra").toBe(a!.x);
  expect(b!.y).toBeGreaterThan(a!.y + a!.height);
  await sinScrollHorizontal(page);
});
