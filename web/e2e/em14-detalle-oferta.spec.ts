/** EM-14 · Detalle de oferta. Un test por criterio de docs/backlog.md. Usa las ofertas del seed. */
import { expect, test, type Page } from "@playwright/test";
import { CONTRASENA, USUARIOS, iniciarSesion, requiereSupabase, sinScrollHorizontal } from "./utils";

/** Publicada, híbrida en Cayma, de ONG Educa Ejemplo (verificada). */
const PUBLICADA = "/ofertas/00000000-0000-4000-b000-000000000002";
/** Borrador de Empresa Datos Demo SAC: ajeno para ONG Educa y para cualquier estudiante. */
const BORRADOR_AJENO = "/ofertas/00000000-0000-4000-b000-000000000005";

test.beforeEach(requiereSupabase);

const postular = (page: Page) => page.getByRole("button", { name: "Postular" }).or(page.getByRole("link", { name: "Postular" }));

test("muestra la oferta completa, con su título en la pestaña, y se puede usar a 360 px", async ({ page }) => {
  await page.goto(PUBLICADA);
  await expect(page.getByRole("heading", { level: 1, name: "Voluntariado en alfabetización digital" })).toBeVisible();
  await expect(page).toHaveTitle(/^Voluntariado en alfabetización digital · EncajaMatch$/);
  await expect(page.getByText("ONG Educa Ejemplo")).toBeVisible();
  await expect(page.getByRole("img", { name: "Organización verificada" })).toBeVisible();
  for (const titulo of ["Actividades y responsabilidades", "Perfil requerido", "Horario", "Ubicación", "Condiciones"]) {
    await expect(page.getByRole("heading", { level: 2, name: titulo })).toBeVisible();
  }
  await expect(page.getByRole("img", { name: "Martes en la mañana: sí" })).toBeVisible();
  await expect(page.getByRole("img", { name: "Lunes en la mañana: no" })).toBeVisible();
  await expect(page.getByText(/^Cayma, /)).toBeVisible();
  await sinScrollHorizontal(page);
});

test("Si la oferta no existe o es un borrador ajeno, se muestra 404", async ({ page }) => {
  await page.goto("/ofertas/00000000-0000-4000-b000-0000000000ff");
  await expect(page.getByRole("heading", { name: "No encontramos esta oferta" })).toBeVisible();

  await page.goto("/ofertas/no-es-un-id");
  await expect(page.getByRole("heading", { name: "No encontramos esta oferta" })).toBeVisible();

  await iniciarSesion(page, "organizacion");
  await page.goto(BORRADOR_AJENO);
  await expect(page.getByRole("heading", { name: "No encontramos esta oferta" })).toBeVisible();
  await expect(page.getByText("Analista de marketing digital")).toHaveCount(0);
});

test("Dado un visitante sin sesión, cuando pulsa «Postular», entonces va a /login y después vuelve a la oferta", async ({
  page,
}) => {
  await page.goto(PUBLICADA);
  await page.getByRole("link", { name: "Postular" }).click();
  await expect(page).toHaveURL(/\/login\?volver=%2Fofertas%2F00000000-0000-4000-b000-000000000002$/);

  await page.getByRole("textbox", { name: "Correo" }).fill(USUARIOS.estudiante);
  await page.getByLabel("Contraseña", { exact: true }).fill(CONTRASENA);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
  await expect(page).toHaveURL(new RegExp(`${PUBLICADA}$`));
  await expect(page.getByRole("heading", { level: 1, name: "Voluntariado en alfabetización digital" })).toBeVisible();
});

test("El botón «Postular» solo se ve para estudiantes y visitantes", async ({ page }) => {
  await page.goto(PUBLICADA);
  await expect(page.getByRole("link", { name: "Postular" })).toBeVisible();

  await iniciarSesion(page, "estudiante");
  await page.goto(PUBLICADA);
  await expect(page.getByRole("button", { name: "Postular" })).toBeVisible();

  for (const rol of ["organizacion", "admin"] as const) {
    await page.context().clearCookies();
    await iniciarSesion(page, rol);
    await page.goto(PUBLICADA);
    await expect(page.getByRole("heading", { level: 1, name: "Voluntariado en alfabetización digital" })).toBeVisible();
    await expect(postular(page)).toHaveCount(0);
  }
});
