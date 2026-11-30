/** EM-9 · Registro e inicio de sesión con rol. Un test por criterio de docs/backlog.md, más lo que pide "Incluye". */
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { CONTRASENA, USUARIOS, iniciarSesion, requiereSupabase, sinScrollHorizontal } from "./utils";

/** Un correo nuevo por test y por proyecto, para no depender de los datos de otro test. */
function correoNuevo(testInfo: TestInfo) {
  return `e2e.${testInfo.project.name}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}@encajamatch.test`;
}

async function entrar(page: Page, email: string, password: string) {
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña").fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
}

/** El título de una sección queda arriba de la pantalla: el enlace #id la encontró. */
async function seccionArriba(page: Page, titulo: string) {
  const caja = await page.getByRole("heading", { name: titulo }).boundingBox();
  expect(caja!.y, `la sección "${titulo}" no quedó arriba`).toBeLessThan(120);
}

test("El formulario no ofrece el rol admin", async ({ page }) => {
  await page.goto("/registro");
  const roles = page.getByRole("group", { name: "¿Cómo usarás EncajaMatch?" }).getByRole("radio");
  await expect(roles).toHaveCount(2);
  await expect(page.getByRole("radio", { name: "Soy estudiante" })).toBeVisible();
  await expect(page.getByRole("radio", { name: "Soy organización" })).toBeVisible();
  await expect(page.getByText(/admin/i)).toHaveCount(0);
});

test("Se puede usar a 360 px", async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== "movil", "El criterio es del móvil (360 px)");
  for (const ruta of ["/registro", "/login", "/privacidad"]) {
    await page.goto(ruta);
    await sinScrollHorizontal(page);
  }
  await page.goto("/registro");
  for (const objetivo of [page.getByLabel("Correo"), page.getByRole("button", { name: "Crear cuenta" })]) {
    const caja = await objetivo.boundingBox();
    expect(caja!.height, "objetivo táctil de 44 px como mínimo").toBeGreaterThanOrEqual(44);
  }
});

test("el aviso del registro enlaza a la política de privacidad, con las secciones del CV y de visibilidad", async ({
  page,
}) => {
  await page.goto("/registro");
  await expect(page.getByText(/^Al crear tu cuenta confirmas que tienes 18 años o más\./)).toBeVisible();
  await page.getByRole("link", { name: "Política de privacidad" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Política de privacidad de EncajaMatch" })).toBeVisible();

  await page.goto("/privacidad#visibilidad");
  await seccionArriba(page, "4. Aparecer como candidato sugerido");
  await page.goto("/privacidad#cv");
  await seccionArriba(page, "3. Tu CV");
});

test.describe("con Supabase", () => {
  test.beforeEach(requiereSupabase);

  test("Dado un visitante, cuando se registra como estudiante, entonces queda con rol estudiante y llega a /estudiante/perfil", async ({
    page,
  }, testInfo) => {
    await page.goto("/registro");
    await page.getByRole("radio", { name: "Soy estudiante" }).check();
    await page.getByLabel("Nombre").fill("Estudiante de prueba");
    await page.getByLabel("Correo").fill(correoNuevo(testInfo));
    await page.getByLabel("Contraseña").fill(CONTRASENA);
    await page.getByRole("button", { name: "Crear cuenta" }).click();

    await expect(page).toHaveURL(/\/estudiante\/perfil$/);
    // La sección de estudiante solo se muestra con rol estudiante: con otro rol, ControlDeRol redirigiría.
    await expect(page.getByRole("heading", { level: 1, name: "Mi perfil" })).toBeVisible();
  });

  test("Dadas credenciales incorrectas, entonces ve «Correo o contraseña incorrectos», sin revelar qué dato falló", async ({
    page,
  }) => {
    // Un correo que existe con otra contraseña…
    await page.goto("/login");
    await entrar(page, USUARIOS.estudiante, "otra-contrasena");
    await expect(page.getByText("Correo o contraseña incorrectos")).toBeVisible();

    // …y un correo que no existe: el mismo mensaje.
    await page.goto("/login");
    await entrar(page, "nadie@encajamatch.test", CONTRASENA);
    await expect(page.getByText("Correo o contraseña incorrectos")).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });

  test("al iniciar sesión vuelve a la página que pidió (?volver=)", async ({ page }) => {
    await page.goto("/estudiante/postulaciones");
    await expect(page).toHaveURL(/\/login\?volver=/);
    await entrar(page, USUARIOS.estudiante, CONTRASENA);
    await expect(page).toHaveURL(/\/estudiante\/postulaciones$/);
  });

  test("un ?volver= que lleva a otro sitio se ignora y entra al inicio de su rol", async ({ page }) => {
    await page.goto("/login?volver=%2F%2Fexample.com");
    await entrar(page, USUARIOS.organizacion, CONTRASENA);
    await expect(page).toHaveURL(/\/organizacion\/perfil$/);
  });

  test("cerrar sesión vuelve al inicio y la sección privada pide entrar de nuevo", async ({ page }) => {
    await iniciarSesion(page, "estudiante");
    await page.goto("/estudiante/perfil");
    await page.getByRole("button", { name: "Cerrar sesión" }).click();
    await expect(page).toHaveURL((url) => url.pathname === "/");

    await page.goto("/estudiante/perfil");
    await expect(page).toHaveURL(/\/login\?volver=/);
  });
});
