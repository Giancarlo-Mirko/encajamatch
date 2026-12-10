/**
 * EM-39 · Navegación sin pestañeo y esqueleto de carga en las páginas privadas. Un test por criterio de docs/backlog.md.
 * El esqueleto (loading.tsx) no tiene E2E: en `npm run dev` dura lo que tarda el servidor local y la prueba
 * pasaba o fallaba según la carga. Se midió con el build de producción (ver el PR de EM-39).
 */
import { expect, test, type Page } from "@playwright/test";
import { iniciarSesion, requiereSupabase, simularApi } from "./utils";

test.beforeEach(requiereSupabase);

/**
 * Un pestañeo dura un par de frames: un toBeVisible al final no lo ve. Cuenta, en cada frame desde ahora,
 * si se ve el enlace «Postulaciones», que solo está en el menú de la app del estudiante (lateral o barra
 * inferior). Devuelve una función que deja de contar y da el resultado.
 */
async function contarFramesConMenu(page: Page) {
  await page.evaluate(() => {
    const w = window as unknown as { frames: { conMenu: number; sinMenu: number }; midiendo: boolean };
    w.frames = { conMenu: 0, sinMenu: 0 };
    w.midiendo = true;
    const medir = () => {
      const enlaces = document.querySelectorAll('a[href="/estudiante/postulaciones"]');
      if ([...enlaces].some((a) => a.getClientRects().length > 0)) w.frames.conMenu++;
      else w.frames.sinMenu++;
      if (w.midiendo) requestAnimationFrame(medir);
    };
    requestAnimationFrame(medir);
  });
  return () =>
    page.evaluate(() => {
      const w = window as unknown as { frames: { conMenu: number; sinMenu: number }; midiendo: boolean };
      w.midiendo = false;
      return w.frames;
    });
}

test("Al pasar del panel a «Ofertas», el menú de la app no desaparece en ningún momento", async ({ page }) => {
  await iniciarSesion(page, "estudiante");
  await simularApi(page);
  await page.goto("/estudiante/recomendaciones");
  await expect(page.getByRole("heading", { level: 1, name: "Recomendadas para ti" })).toBeVisible();

  const frames = await contarFramesConMenu(page);
  // Con Enter y no con clic: en móvil, el indicador de Next en dev tapa la barra inferior.
  await page.getByRole("link", { name: "Ofertas", exact: true }).press("Enter");
  await expect(page).toHaveURL(/\/ofertas$/);
  await expect(page.getByRole("heading", { level: 1, name: "Ofertas" })).toBeVisible();
  expect((await frames()).sinMenu).toBe(0);
  await expect(page.getByRole("link", { name: "Ingresar" })).toHaveCount(0);
});

test("Después de cerrar sesión, «Ofertas» no muestra el menú de la app ni un instante", async ({ page }) => {
  await iniciarSesion(page, "estudiante");
  await simularApi(page);
  await page.goto("/estudiante/recomendaciones");
  await expect(page.getByRole("heading", { level: 1, name: "Recomendadas para ti" })).toBeVisible();
  await page.getByRole("button", { name: "Cerrar sesión" }).filter({ visible: true }).press("Enter");
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole("link", { name: "Ingresar" })).toBeVisible();

  const frames = await contarFramesConMenu(page);
  await page.getByRole("banner").getByRole("link", { name: "Ofertas" }).press("Enter");
  await expect(page.getByRole("heading", { level: 1, name: "Ofertas" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Ingresar" })).toBeVisible();
  expect((await frames()).conMenu).toBe(0);
});
