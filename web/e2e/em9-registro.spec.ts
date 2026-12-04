/** EM-9 · Registro e inicio de sesión con rol. Un test por criterio de docs/backlog.md, más lo que pide "Incluye". */
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { CONTRASENA, USUARIOS, iniciarSesion, requiereSupabase, sinScrollHorizontal } from "./utils";

/** Un correo nuevo por test y por proyecto, para no depender de los datos de otro test. */
function correoNuevo(testInfo: TestInfo) {
  return `e2e.${testInfo.project.name}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}@encajamatch.test`;
}

async function entrar(page: Page, email: string, password: string) {
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Iniciar sesión" }).click();
}

/** Llena el registro como estudiante; la confirmación se puede cambiar para probar que no coincide. */
async function llenarRegistro(page: Page, email: string, confirmacion = CONTRASENA) {
  await page.getByRole("radio", { name: "Soy estudiante" }).check();
  await page.getByLabel("Nombre").fill("Estudiante");
  await page.getByLabel("Apellidos").fill("De Prueba");
  await page.getByLabel("Correo").fill(email);
  await page.getByLabel("Contraseña", { exact: true }).fill(CONTRASENA);
  await page.getByLabel("Confirmación de contraseña", { exact: true }).fill(confirmacion);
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

test("Si las dos contraseñas no coinciden, no se crea la cuenta y ve «Las contraseñas no coinciden»", async ({
  page,
}, testInfo) => {
  await page.goto("/registro");
  await llenarRegistro(page, correoNuevo(testInfo), "Otra123!");
  await page.getByRole("button", { name: "Crear cuenta" }).click();

  await expect(page.getByText("Las contraseñas no coinciden.")).toBeVisible();
  await expect(page).toHaveURL(/\/registro$/);
  // Conserva lo escrito, salvo las contraseñas.
  await expect(page.getByLabel("Apellidos")).toHaveValue("De Prueba");
});

test("Si el nombre o los apellidos tienen números o símbolos, no se crea la cuenta y ve «Usa solo letras en tu nombre y apellidos»", async ({
  page,
}, testInfo) => {
  await page.goto("/registro");
  await llenarRegistro(page, correoNuevo(testInfo));
  for (const [nombre, apellidos] of [
    ["Ana2", "De Prueba"],
    ["Estudiante", "De Prueba!"],
  ]) {
    await page.getByLabel("Nombre").fill(nombre);
    await page.getByLabel("Apellidos").fill(apellidos);
    await page.getByLabel("Contraseña", { exact: true }).fill(CONTRASENA);
    await page.getByLabel("Confirmación de contraseña", { exact: true }).fill(CONTRASENA);
    await page.getByRole("button", { name: "Crear cuenta" }).click();
    await expect(page.getByText("Usa solo letras en tu nombre y apellidos.")).toBeVisible();
    await expect(page).toHaveURL(/\/registro$/);
  }
});

test("El botón del ojo muestra y oculta la contraseña", async ({ page }) => {
  await page.goto("/registro");
  const contrasena = page.getByLabel("Contraseña", { exact: true });
  const ojo = page.getByRole("button", { name: "Mostrar contraseña", exact: true });
  await contrasena.fill("secreta123");
  await expect(contrasena).toHaveAttribute("type", "password");

  await ojo.click();
  await expect(contrasena).toHaveAttribute("type", "text");
  await expect(ojo).toHaveAttribute("aria-pressed", "true");
  await expect(contrasena).toHaveValue("secreta123");
  // Cada campo tiene su propio ojo: la confirmación sigue oculta.
  await expect(page.getByLabel("Confirmación de contraseña", { exact: true })).toHaveAttribute("type", "password");

  await ojo.click();
  await expect(contrasena).toHaveAttribute("type", "password");

  await page.goto("/login");
  await page.getByRole("button", { name: "Mostrar contraseña" }).click();
  await expect(page.getByLabel("Contraseña", { exact: true })).toHaveAttribute("type", "text");
});

test("al pasar de /registro a /login dentro de la app, no quedan ids repetidos", async ({ page }) => {
  // Next conserva oculta la página anterior (<Activity>): un id fijo como "email" quedaría dos veces
  // y la etiqueta "Correo" de /login apuntaría al campo oculto de /registro.
  await page.goto("/registro");
  await page.getByRole("link", { name: "Inicia sesión" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Iniciar sesión" })).toBeVisible();

  const repetidos = await page.evaluate(() => {
    const ids = [...document.querySelectorAll("[id]")].map((e) => e.id);
    return ids.filter((id, i) => ids.indexOf(id) !== i);
  });
  expect(repetidos).toEqual([]);
  await page.getByRole("textbox", { name: "Correo" }).fill("alguien@encajamatch.test");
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
    await llenarRegistro(page, correoNuevo(testInfo));
    await page.getByRole("button", { name: "Crear cuenta" }).click();

    await expect(page).toHaveURL(/\/estudiante\/perfil$/);
    // La sección de estudiante solo se muestra con rol estudiante: con otro rol, ControlDeRol redirigiría.
    await expect(page.getByRole("heading", { level: 1, name: "Mi perfil" })).toBeVisible();
  });

  test("acepta tildes, ñ, apóstrofo y guion, y junta los espacios repetidos", async ({ page }, testInfo) => {
    const email = correoNuevo(testInfo);
    await page.goto("/registro");
    await llenarRegistro(page, email);
    await page.getByLabel("Nombre").fill("María   José");
    await page.getByLabel("Apellidos").fill("O’Connor-Ñúñez");
    await page.getByRole("button", { name: "Crear cuenta" }).click();
    await expect(page).toHaveURL(/\/estudiante\/perfil$/);

    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      auth: { persistSession: false },
    });
    const { data } = await supabase.auth.signInWithPassword({ email, password: CONTRASENA });
    const { data: perfil } = await supabase.from("perfiles").select("nombre").eq("id", data.user!.id).single();
    expect(perfil?.nombre).toBe("María José O’Connor-Ñúñez");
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
