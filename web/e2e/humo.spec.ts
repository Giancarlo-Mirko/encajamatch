/** EM-6 · Test de humo. Cubre también los criterios de EM-4 que necesitan navegador y sesión. */
import { expect, test } from "@playwright/test";
import { iniciarSesion, requiereSupabase, sinScrollHorizontal, type RolDePrueba } from "./utils";

test("el inicio carga y no tiene scroll horizontal", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1, name: /encajan contigo/i })).toBeVisible();
  await sinScrollHorizontal(page);
});

test("/login es accesible", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByRole("heading", { level: 1, name: "Iniciar sesión" })).toBeVisible();
  await sinScrollHorizontal(page);
});

test("los componentes compartidos entran en la pantalla sin scroll horizontal", async ({ page }) => {
  await page.goto("/patrones");
  await expect(page.getByRole("group", { name: "Disponibilidad" })).toBeVisible();
  await sinScrollHorizontal(page);
});

test("sin sesión, una ruta privada lleva a /login", async ({ page }) => {
  await page.goto("/estudiante/perfil");
  await expect(page).toHaveURL(/\/login\?volver=%2Festudiante%2Fperfil$/);
});

test.describe("con sesión", () => {
  test.beforeEach(requiereSupabase);

  const INICIOS: Record<RolDePrueba, { ruta: string; titulo: string }> = {
    estudiante: { ruta: "/estudiante/perfil", titulo: "Mi perfil" },
    organizacion: { ruta: "/organizacion/perfil", titulo: "Mi organización" },
    organizacionPendiente: { ruta: "/organizacion/perfil", titulo: "Mi organización" },
    admin: { ruta: "/admin", titulo: "Administración" },
  };

  for (const [rol, inicio] of Object.entries(INICIOS) as [RolDePrueba, (typeof INICIOS)[RolDePrueba]][]) {
    test(`iniciarSesion funciona como ${rol}`, async ({ page }) => {
      await iniciarSesion(page, rol);
      await page.goto(inicio.ruta);
      await expect(page.getByRole("heading", { level: 1, name: inicio.titulo })).toBeVisible();
      await sinScrollHorizontal(page);
    });
  }

  test("un estudiante que entra a otra sección vuelve a su propio inicio", async ({ page }) => {
    await iniciarSesion(page, "estudiante");
    await page.goto("/organizacion/perfil");
    await expect(page).toHaveURL(/\/estudiante\/perfil$/);
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/estudiante\/perfil$/);
  });

  test("a 1280 px se ve la navegación completa", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "escritorio", "La navegación completa es la del escritorio");
    await iniciarSesion(page, "estudiante");
    await page.goto("/estudiante/perfil");
    const nav = page.getByRole("navigation", { name: "Navegación principal" });
    for (const texto of ["Inicio", "Ofertas", "Postulaciones", "Perfil"]) {
      await expect(nav.getByRole("link", { name: texto })).toBeVisible();
    }
  });

  test("en móvil la navegación es una barra inferior que se usa con el pulgar", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "movil", "La barra inferior es solo del móvil");
    await iniciarSesion(page, "estudiante");
    await page.goto("/estudiante/perfil");
    const enlace = page.getByRole("navigation", { name: "Navegación principal" }).getByRole("link", { name: "Perfil" });
    const caja = await enlace.boundingBox();
    expect(caja!.height, "objetivo táctil de 44 px como mínimo").toBeGreaterThanOrEqual(44);
    expect(caja!.y + caja!.height).toBeGreaterThan(740 - 80); // pegada al borde inferior
  });
});
