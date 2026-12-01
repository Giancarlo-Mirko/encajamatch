/** EM-13 · Crear y editar oferta. Un test por criterio de docs/backlog.md, más la edición que pide "Incluye". */
import { expect, test, type Page, type TestInfo } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import { CONTRASENA, USUARIOS, iniciarSesion, requiereSupabase, simularApi, sinScrollHorizontal } from "./utils";

/** Oferta publicada de Empresa Datos Demo SAC (supabase/seed.sql). */
const OFERTA_DE_OTRA = "00000000-0000-4000-b000-000000000001";

const enDias = (dias: number) => new Date(Date.now() + dias * 86_400_000).toISOString().slice(0, 10);

/** Un título nuevo por test y por proyecto, para no depender de los datos de otro test. */
const tituloNuevo = (testInfo: TestInfo) =>
  `Oferta E2E ${testInfo.project.name} ${Date.now()} ${Math.random().toString(36).slice(2, 6)}`;

/** Completa todo lo obligatorio para publicar, como oferta remota. */
async function llenarOferta(page: Page, titulo: string, tipo = "Práctica preprofesional") {
  await page.getByLabel("Título", { exact: true }).fill(titulo);
  await page.getByRole("radio", { name: tipo, exact: true }).check();
  await page.getByLabel("Habilidades obligatorias").fill("excel");
  await page.getByRole("option", { name: "Excel", exact: true }).click();
  await page.getByLabel("Actividades", { exact: true }).fill("Apoyar en el análisis de datos del área.");
  await page.getByLabel("Responsabilidades", { exact: true }).fill("Preparar un reporte semanal.");
  await page.getByRole("button", { name: "Lunes en la mañana" }).click();
  await page.getByLabel("Horas por semana").fill("20");
  await page.getByLabel("Fecha de inicio").fill(enDias(14));
  await page.getByLabel("Duración (meses)").fill("3");
  await page.getByRole("radio", { name: "Remoto", exact: true }).check();
  await page.getByLabel("Fecha límite para postular").fill(enDias(7));
  if (tipo !== "Voluntariado") await page.getByLabel("Subvención mensual (S/)").fill("1130");
}

/** La fila de la oferta en "Mis ofertas". */
const filaDe = (page: Page, titulo: string) => page.getByRole("listitem").filter({ hasText: titulo });

test.describe("con Supabase", () => {
  test.beforeEach(async ({ page }) => {
    await requiereSupabase();
    await simularApi(page);
  });

  test("Dada una organización verificada, cuando completa los campos obligatorios y publica, entonces la oferta queda publicada", async ({
    page,
  }, testInfo) => {
    const titulo = tituloNuevo(testInfo);
    await iniciarSesion(page, "organizacion");
    await page.goto("/organizacion/ofertas/nueva");
    await llenarOferta(page, titulo);

    // Al publicar se regenera el embedding de la oferta (con mocks en local no hay petición).
    const embedding =
      process.env.NEXT_PUBLIC_USE_MOCKS === "true"
        ? null
        : page.waitForRequest((r) => r.method() === "POST" && r.url().includes("/api/embeddings/ofertas/"));
    await page.getByRole("button", { name: "Publicar" }).click();
    await embedding;

    await expect(page).toHaveURL(/\/organizacion\/ofertas$/);
    await expect(filaDe(page, titulo).getByText("Publicada", { exact: true })).toBeVisible();

    // Next conserva oculta la página anterior: la siguiente "Nueva oferta" tiene que empezar vacía.
    // (El botón del encabezado: en móvil, el indicador de Next en desarrollo tapa la barra inferior).
    await page.getByRole("main").getByRole("link", { name: "Nueva oferta" }).click();
    await expect(page.getByRole("textbox", { name: "Título", exact: true })).toHaveValue("");
  });

  test("Dada una organización no verificada, cuando intenta publicar, entonces no puede y ve «Cuenta pendiente de verificación»", async ({
    page,
  }, testInfo) => {
    const titulo = tituloNuevo(testInfo);
    await iniciarSesion(page, "organizacionPendiente");
    await page.goto("/organizacion/ofertas/nueva");
    await expect(page.getByText("Cuenta pendiente de verificación")).toBeVisible();
    await expect(page.getByRole("button", { name: "Publicar" })).toBeDisabled();

    // Lo que sí puede hacer: guardar un borrador.
    await page.getByLabel("Título", { exact: true }).fill(titulo);
    await page.getByRole("button", { name: "Guardar borrador" }).click();
    await expect(page).toHaveURL(/\/organizacion\/ofertas$/);
    await expect(filaDe(page, titulo).getByText("Borrador", { exact: true })).toBeVisible();
  });

  test("Dada una oferta presencial o híbrida sin ubicación, entonces no se puede guardar", async ({ page }, testInfo) => {
    await iniciarSesion(page, "organizacion");
    for (const modalidad of ["Presencial", "Híbrido"]) {
      await page.goto("/organizacion/ofertas/nueva");
      await page.getByLabel("Título", { exact: true }).fill(tituloNuevo(testInfo));
      await page.getByRole("radio", { name: modalidad, exact: true }).check();
      await page.getByRole("button", { name: "Guardar borrador" }).click();

      await expect(page.getByText("Elige la ubicación: es obligatoria si la oferta no es remota.")).toBeVisible();
      await expect(page).toHaveURL(/\/organizacion\/ofertas\/nueva$/);
    }
  });

  test("Dado el tipo voluntariado, entonces el campo de subvención no es obligatorio", async ({ page }, testInfo) => {
    const titulo = tituloNuevo(testInfo);
    await iniciarSesion(page, "organizacion");
    await page.goto("/organizacion/ofertas/nueva");
    await llenarOferta(page, titulo, "Práctica profesional");

    // En una práctica sí es obligatoria…
    await page.getByLabel("Subvención mensual (S/)").fill("");
    await page.getByRole("button", { name: "Publicar" }).click();
    await expect(page.getByText("Indica la subvención mensual en soles (0 o más).")).toBeVisible();

    // …en un voluntariado el campo desaparece y la oferta se publica sin ella.
    await page.getByRole("radio", { name: "Voluntariado", exact: true }).check();
    await expect(page.getByLabel("Subvención mensual (S/)")).toHaveCount(0);
    await page.getByRole("button", { name: "Publicar" }).click();
    await expect(page).toHaveURL(/\/organizacion\/ofertas$/);
    await expect(filaDe(page, titulo).getByText("Publicada", { exact: true })).toBeVisible();
  });

  test("Una organización no puede editar ofertas de otra (lo garantiza la RLS)", async ({ page }) => {
    // En la app: la página de edición no muestra la oferta ni el formulario.
    await iniciarSesion(page, "organizacion");
    await page.goto(`/organizacion/ofertas/${OFERTA_DE_OTRA}/editar`);
    await expect(page.getByText("No encontramos esta oferta")).toBeVisible();
    await expect(page.getByRole("button", { name: /Guardar|Publicar/ })).toHaveCount(0);

    // En la base de datos: un UPDATE directo con la sesión de esa organización no cambia ninguna fila.
    const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
      auth: { persistSession: false },
    });
    await supabase.auth.signInWithPassword({ email: USUARIOS.organizacion, password: CONTRASENA });
    const { data } = await supabase
      .from("ofertas")
      .update({ titulo: "Cambiada por otra organización" })
      .eq("id", OFERTA_DE_OTRA)
      .select("id");
    expect(data ?? []).toHaveLength(0);
  });

  test("El formulario se puede completar en un móvil de 360 px", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "movil", "El criterio es del móvil (360 px)");
    const titulo = tituloNuevo(testInfo);
    await iniciarSesion(page, "organizacion");
    await page.goto("/organizacion/ofertas/nueva");
    await llenarOferta(page, titulo);
    // Híbrida, para usar también la ubicación y los días presenciales.
    await page.getByRole("radio", { name: "Híbrido", exact: true }).check();
    await page.getByLabel("Ubicación").fill("cayma");
    await page.getByRole("option", { name: "Cayma, Arequipa, Arequipa" }).click();
    await page.getByLabel("Días presenciales por semana").fill("2");
    await sinScrollHorizontal(page);

    const publicar = page.getByRole("button", { name: "Publicar" });
    expect((await publicar.boundingBox())!.width, "el botón ocupa todo el ancho").toBeGreaterThan(300);
    await publicar.click();
    await expect(page).toHaveURL(/\/organizacion\/ofertas$/);
    await expect(filaDe(page, titulo).getByText("Publicada", { exact: true })).toBeVisible();
    await sinScrollHorizontal(page);
  });

  test("edita una oferta propia y guarda los cambios", async ({ page }, testInfo) => {
    const titulo = tituloNuevo(testInfo);
    await iniciarSesion(page, "organizacion");
    await page.goto("/organizacion/ofertas/nueva");
    await page.getByLabel("Título", { exact: true }).fill(titulo);
    await page.getByRole("button", { name: "Guardar borrador" }).click();
    await expect(page).toHaveURL(/\/organizacion\/ofertas$/);

    // Tras navegar dentro de la app, la página de alta sigue oculta en el DOM (Activity de Next):
    // getByRole ignora lo oculto; getByLabel no.
    await page.getByRole("link", { name: `Editar ${titulo}` }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Editar oferta" })).toBeVisible();
    const campoTitulo = page.getByRole("textbox", { name: "Título", exact: true });
    await expect(campoTitulo).toHaveValue(titulo);
    await campoTitulo.fill(`${titulo} (editada)`);
    await page.getByRole("button", { name: "Guardar borrador" }).click();

    await expect(page).toHaveURL(/\/organizacion\/ofertas$/);
    await expect(page.getByRole("heading", { name: `${titulo} (editada)` })).toBeVisible();
  });
});
