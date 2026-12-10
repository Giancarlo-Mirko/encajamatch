/** EM-36 · Sesión en las páginas públicas. Un test por criterio de docs/backlog.md. */
import { expect, test } from "@playwright/test";
import { iniciarSesion, requiereSupabase, sinScrollHorizontal } from "./utils";

test.beforeEach(requiereSupabase);

const menu = (page: import("@playwright/test").Page) =>
  page.getByRole("navigation", { name: "Navegación principal" });

const INICIO = { estudiante: "Inicio", admin: "Panel" } as const;

for (const rol of ["estudiante", "admin"] as const) {
  test(`Dado un estudiante o un admin con sesión, cuando entra a /ofertas, entonces ve su menú con «Ofertas» marcado y puede volver a su inicio o cerrar sesión (${rol})`, async ({
    page,
  }) => {
    await iniciarSesion(page, rol);
    await page.goto("/ofertas");
    await expect(menu(page).getByRole("link", { name: "Ofertas" })).toHaveAttribute("aria-current", "page");
    await expect(menu(page).getByRole("link", { name: INICIO[rol] })).toHaveAttribute(
      "href",
      rol === "admin" ? "/admin" : "/estudiante/recomendaciones",
    );
    await page.getByRole("button", { name: "Cerrar sesión" }).click();
    await expect(page.getByRole("link", { name: "Ingresar" })).toBeVisible();
  });
}

test("Con la sesión abierta, ninguna página pública muestra «Ingresar»", async ({ page }) => {
  await iniciarSesion(page, "estudiante");
  // "/" tiene su propia cabecera desde EM-37 (con «Mi panel»): la cubre em37-landing.spec.ts.
  for (const ruta of ["/ofertas", "/privacidad"]) {
    await page.goto(ruta);
    await expect(menu(page).getByRole("link", { name: "Ofertas" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Ingresar" })).toHaveCount(0);
  }
});

test("Sin sesión, las páginas públicas se ven como antes, con «Ingresar»", async ({ page }) => {
  for (const ruta of ["/", "/ofertas", "/privacidad"]) {
    await page.goto(ruta);
    await expect(menu(page).getByRole("link", { name: "Ingresar" })).toBeVisible();
    await expect(menu(page).getByRole("link", { name: "Inicio" })).toHaveCount(0);
  }
});

test("A 360 px no hay scroll horizontal y la barra inferior no tapa el contenido", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "movil", "La barra inferior es solo del móvil");
  await iniciarSesion(page, "estudiante");
  await page.goto("/privacidad");
  await sinScrollHorizontal(page);
  await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
  const barra = await menu(page).boundingBox();
  const caja = await page.getByRole("main").boundingBox();
  expect(caja!.y + caja!.height, "el final del contenido queda encima de la barra").toBeLessThanOrEqual(barra!.y);
});
