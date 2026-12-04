/** EM-10 · Perfil de estudiante. Un test por criterio de docs/backlog.md, más el guardado que pide "Incluye". */
import { expect, test, type Page } from "@playwright/test";
import { registrarEstudiante, requiereSupabase, simularApi, sinScrollHorizontal } from "./utils";

const CON_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS === "true";

/** Completa lo obligatorio. Sin `franja`, no marca ninguna en la grilla. */
async function llenarPerfil(page: Page, { franja = true } = {}) {
  await page.getByRole("combobox", { name: "Carrera" }).selectOption({ label: "Ingeniería de Sistemas" });
  await page.getByRole("combobox", { name: "Ciclo" }).selectOption("5");
  await page.getByRole("checkbox", { name: "Práctica preprofesional" }).check();
  await page.getByRole("checkbox", { name: "Remoto" }).check();
  if (franja) await page.getByRole("button", { name: "Lunes en la mañana" }).click();
  await page.getByRole("spinbutton", { name: "Horas por semana" }).fill("20");
}

test.describe("con Supabase", () => {
  test.beforeEach(async ({ page }) => {
    await requiereSupabase();
    await simularApi(page);
    await registrarEstudiante(page);
    await page.goto("/estudiante/perfil");
  });

  test("un estudiante sin perfil lo completa, lo guarda y se regeneran sus recomendaciones", async ({ page }) => {
    // Sin perfil el formulario sale vacío, y la casilla de visibilidad, desmarcada.
    await expect(page.getByRole("combobox", { name: "Carrera" })).toHaveValue("");
    await expect(page.getByRole("checkbox", { name: /Quiero aparecer como candidato sugerido/ })).not.toBeChecked();
    await llenarPerfil(page);

    // Al guardar se regenera el embedding (con mocks en local no hay petición).
    const embedding = CON_MOCKS
      ? null
      : page.waitForRequest((r) => r.method() === "POST" && r.url().endsWith("/api/embeddings/estudiante"));
    await page.getByRole("button", { name: "Guardar perfil" }).click();
    await embedding;
    await expect(page.getByText("Perfil guardado.")).toBeVisible();

    await page.reload();
    await expect(page.getByRole("combobox", { name: "Carrera" })).toHaveValue("ingenieria-de-sistemas");
    await expect(page.getByRole("button", { name: "Lunes en la mañana" })).toHaveAttribute("aria-pressed", "true");
  });

  test("Dado que no marca ninguna franja, cuando intenta guardar, entonces no puede y ve el motivo", async ({ page }) => {
    await llenarPerfil(page, { franja: false });
    await page.getByRole("button", { name: "Guardar perfil" }).click();
    await expect(page.getByText("Marca al menos una franja en tu disponibilidad.")).toBeVisible();

    // No se guardó nada: al volver a entrar, el perfil sigue vacío.
    await page.reload();
    await expect(page.getByRole("combobox", { name: "Carrera" })).toHaveValue("");
  });

  test("Las habilidades solo se eligen del catálogo; no se acepta texto libre", async ({ page }) => {
    const buscador = page.getByRole("combobox", { name: "Habilidades" });
    await buscador.fill("Habilidad inventada");
    await expect(page.getByText("No hay coincidencias en el catálogo.")).toBeVisible();
    await buscador.press("Enter");
    await expect(page.getByRole("button", { name: "Quitar Habilidad inventada" })).toHaveCount(0);

    await buscador.fill("pyth");
    await page.getByRole("option", { name: "Python", exact: true }).click();
    await expect(page.getByRole("button", { name: "Quitar Python" })).toBeVisible();
  });

  test("Dado que guarda bien pero falla la llamada a la API, entonces los datos quedan guardados y aparece el aviso «No pudimos actualizar tus recomendaciones; reintenta»", async ({
    page,
  }) => {
    test.skip(CON_MOCKS, "Con NEXT_PUBLIC_USE_MOCKS=true la web no llama a la API; en el CI va en false");
    await simularApi(page, { status: 500 });
    await llenarPerfil(page);
    await page.getByRole("button", { name: "Guardar perfil" }).click();
    await expect(page.getByText("No pudimos actualizar tus recomendaciones; reintenta.")).toBeVisible();
    await expect(page.getByRole("button", { name: "Reintentar" })).toBeVisible();

    await page.reload();
    await expect(page.getByRole("combobox", { name: "Carrera" })).toHaveValue("ingenieria-de-sistemas");
  });

  test("La grilla de disponibilidad se puede usar al tacto a 360 px", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "movil", "El tacto a 360 px es del proyecto móvil");
    const bloque = page.getByRole("button", { name: "Miércoles en la tarde" });
    const caja = await bloque.boundingBox();
    expect(caja!.height, "objetivo táctil de 44 px como mínimo").toBeGreaterThanOrEqual(44);

    await bloque.tap();
    await expect(bloque).toHaveAttribute("aria-pressed", "true");
    await bloque.tap();
    await expect(bloque).toHaveAttribute("aria-pressed", "false");
    await sinScrollHorizontal(page);
  });

  test("Escribiendo «cayma» en la ubicación aparece «Cayma, Arequipa, Arequipa»", async ({ page }) => {
    await page.getByRole("combobox", { name: "Ubicación" }).fill("cayma");
    await expect(page.getByRole("option", { name: "Cayma, Arequipa, Arequipa" })).toBeVisible();
  });
});
