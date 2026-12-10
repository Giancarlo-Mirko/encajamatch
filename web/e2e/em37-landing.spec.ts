/** EM-37 · Landing nueva con cabecera según la sesión. Un test por criterio de docs/backlog.md. */
import { expect, test, type Page } from "@playwright/test";
import { iniciarSesion, requiereSupabase, sinScrollHorizontal } from "./utils";

test.beforeEach(requiereSupabase);

const cabecera = (page: Page) => page.getByRole("banner");

test("Sin sesión, la cabecera muestra «Ofertas», «Ingresar» y «Crear cuenta», y la landing lleva a las ofertas y al registro", async ({
  page,
}, testInfo) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /encajan contigo/i })).toBeVisible();
  await expect(cabecera(page).getByRole("link", { name: "Ofertas" })).toBeVisible();
  await expect(cabecera(page).getByRole("link", { name: "Ingresar" })).toHaveAttribute("href", "/login");
  // En móvil «Crear cuenta» vive en la portada, para que la cabecera entre en 360 px.
  const crear = cabecera(page).getByRole("link", { name: "Crear cuenta" });
  if (testInfo.project.name === "escritorio") await expect(crear).toBeVisible();
  else await expect(crear).toBeHidden();
  await expect(page.getByRole("link", { name: "Crear cuenta gratis" })).toHaveAttribute("href", "/registro");
  await expect(page.getByRole("link", { name: "Ver ofertas" })).toHaveAttribute("href", "/ofertas");
});

test("Las ofertas recientes son ofertas vigentes de la BD y enlazan a su detalle", async ({ page }) => {
  await page.goto("/");
  const recientes = page.getByRole("region", { name: "Ofertas recientes" });
  await expect(recientes.getByRole("article")).toHaveCount(3);
  await recientes.getByRole("link", { name: "Ver detalle" }).first().click();
  await expect(page).toHaveURL(/\/ofertas\/[0-9a-f-]{36}$/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
});

const PANEL = {
  estudiante: "/estudiante/recomendaciones",
  organizacion: "/organizacion/ofertas",
  admin: "/admin",
} as const;

for (const [rol, panel] of Object.entries(PANEL) as [keyof typeof PANEL, string][]) {
  test(`Con sesión, la landing muestra arriba «Mi panel» y «Cerrar sesión», sin el menú de la app ni «Ingresar» (${rol})`, async ({
    page,
  }) => {
    await iniciarSesion(page, rol);
    await page.goto("/");
    await expect(cabecera(page).getByRole("link", { name: "Mi panel" })).toHaveAttribute("href", panel);
    await expect(cabecera(page).getByRole("button", { name: "Cerrar sesión" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Ingresar" })).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Crear cuenta gratis" })).toHaveCount(0);
    await expect(page.getByRole("complementary")).toHaveCount(0); // el menú lateral de la app
    await expect(page.getByRole("link", { name: "Ir a mi panel" })).toHaveAttribute("href", panel);
  });
}

test("Desde una sección privada, el logo lleva a la landing y «Mi panel» devuelve al panel", async ({ page }) => {
  await iniciarSesion(page, "estudiante");
  await page.goto("/estudiante/perfil");
  await page.getByRole("link", { name: "EncajaMatch, ir al inicio" }).filter({ visible: true }).click();
  await expect(page).toHaveURL(/\/$/);
  await cabecera(page).filter({ visible: true }).getByRole("link", { name: "Mi panel" }).click();
  await expect(page).toHaveURL(/\/estudiante\/recomendaciones$/);
});

test("«Cerrar sesión» en la landing la deja sin sesión, con «Ingresar»", async ({ page }) => {
  await iniciarSesion(page, "estudiante");
  await page.goto("/");
  await cabecera(page).getByRole("button", { name: "Cerrar sesión" }).click();
  await expect(cabecera(page).getByRole("link", { name: "Ingresar" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Mi panel" })).toHaveCount(0);
});

test("A 360 px la landing no tiene scroll horizontal, con o sin sesión", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "movil", "El ancho de 360 px es el del proyecto móvil");
  await page.goto("/");
  await expect(page.getByRole("region", { name: "Ofertas recientes" }).getByRole("article").first()).toBeVisible();
  await sinScrollHorizontal(page);
  await iniciarSesion(page, "estudiante");
  await page.goto("/");
  await expect(cabecera(page).getByRole("link", { name: "Mi panel" })).toBeVisible();
  await sinScrollHorizontal(page);
});
