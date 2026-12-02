/** EM-15 · Listado público con filtros. Un test por criterio de docs/backlog.md. */
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";
import { CONTRASENA, USUARIOS, iniciarSesion, requiereSupabase, sinScrollHorizontal } from "./utils";

test.beforeEach(requiereSupabase);

/** Los títulos de las tarjetas, cuando ya cargaron. */
async function titulos(page: Page) {
  await expect(page.getByRole("article").first()).toBeVisible();
  return page.getByRole("article").getByRole("heading").allTextContents();
}

/** En móvil los filtros van plegados en "Filtros". */
async function abrirFiltros(page: Page) {
  if (test.info().project.name === "movil") await page.getByText("Filtros", { exact: true }).click();
}

test("Las ofertas en borrador o vencidas (fecha_limite < hoy) nunca aparecen", async ({ page }) => {
  // Tres ofertas propias en Tumbes, donde el seed no tiene ninguna: vigente, vencida y borrador.
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });
  const { data: sesion } = await supabase.auth.signInWithPassword({ email: USUARIOS.organizacion, password: CONTRASENA });
  const marca = `${test.info().project.name} ${Date.now()}`;
  const base = {
    organizacion_id: sesion.user!.id,
    tipo: "voluntariado" as const,
    actividades: "Actividades de prueba.",
    responsabilidades: "Responsabilidades de prueba.",
    bloques: ["sab-manana"],
    horas_semana: 6,
    fecha_inicio: "2027-03-01",
    duracion_meses: 2,
    modalidad: "presencial" as const,
    ubigeo: "240101",
  };
  const haceDosDias = new Date(Date.now() - 2 * 86_400_000).toISOString().slice(0, 10);
  const { error } = await supabase.from("ofertas").insert([
    { ...base, titulo: `Vigente E2E ${marca}`, fecha_limite: "2027-06-30", estado: "publicada" },
    { ...base, titulo: `Vencida E2E ${marca}`, fecha_limite: haceDosDias, estado: "publicada" },
    { ...base, titulo: `Borrador E2E ${marca}`, fecha_limite: "2027-06-30", estado: "borrador" },
  ]);
  expect(error).toBeNull();

  // Con la sesión de la dueña: la RLS le deja leer su borrador, pero el listado no lo muestra.
  await iniciarSesion(page, "organizacion");
  await page.goto("/ofertas?departamento=24");
  await expect(page.getByRole("heading", { name: `Vigente E2E ${marca}` })).toBeVisible();
  await expect(page.getByRole("heading", { name: `Vencida E2E ${marca}` })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: `Borrador E2E ${marca}` })).toHaveCount(0);
});

test("Los filtros se combinan con Y. Si no hay resultados, se muestra un estado vacío", async ({ page }) => {
  await page.goto("/ofertas");
  await abrirFiltros(page);
  await page.getByRole("combobox", { name: "Tipo" }).selectOption({ label: "Voluntariado" });
  await page.getByRole("combobox", { name: "Departamento" }).selectOption({ label: "Arequipa" });
  await page.getByRole("button", { name: "Filtrar" }).click();
  await expect(page).toHaveURL(/tipo=voluntariado/);
  await expect(page).toHaveURL(/departamento=04/);

  // Voluntariado y Arequipa: sí. Solo uno de los dos: no.
  await expect(page.getByRole("heading", { name: "Voluntariado en alfabetización digital" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Practicante de psicología educativa" })).toHaveCount(0);
  await expect(page.getByRole("heading", { name: "Voluntariado logístico en Piura" })).toHaveCount(0);

  // Voluntariado híbrido en Ucayali: no hay ninguno.
  await page.goto("/ofertas?tipo=voluntariado&modalidad=hibrido&departamento=25");
  await expect(page.getByRole("heading", { name: "No hay ofertas con esos filtros" })).toBeVisible();
  await expect(page.getByRole("article")).toHaveCount(0);
});

test("Al copiar la URL con filtros y abrirla, se ven los mismos resultados", async ({ page, context }) => {
  const url = "/ofertas?tipo=practica_profesional&carrera=administracion&departamento=08";
  await page.goto(url);
  // Pide Administración o acepta cualquier carrera.
  expect((await titulos(page)).sort()).toEqual([
    "Asistente de gestión de proyectos",
    "Práctica de apoyo a procesos en Cusco",
    "Práctica de revisión de archivos en Cusco",
    "Práctica de seguimiento documental en Cusco",
  ]);
  await abrirFiltros(page);
  await expect(page.getByRole("combobox", { name: "Carrera" })).toHaveValue("administracion");

  const otra = await context.newPage();
  await otra.goto(url);
  expect(await titulos(otra)).toEqual(await titulos(page));
  await abrirFiltros(otra);
  await expect(otra.getByRole("combobox", { name: "Departamento" })).toHaveValue("08");

  // La paginación conserva los filtros: la página 2 también se puede compartir.
  await page.goto("/ofertas?tipo=practica_preprofesional");
  await page.getByRole("link", { name: "Siguiente" }).click();
  await expect(page).toHaveURL(/\/ofertas\?tipo=practica_preprofesional&pagina=2$/);
  const pagina2 = await titulos(page);
  await otra.goto(page.url());
  expect(await titulos(otra)).toEqual(pagina2);
});

test("Una columna a 360 px y dos o más a 1280 px", async ({ page }) => {
  await page.goto("/ofertas");
  const tarjetas = page.getByRole("article");
  await expect(tarjetas.nth(1)).toBeVisible();
  const [a, b] = [(await tarjetas.nth(0).boundingBox())!, (await tarjetas.nth(1).boundingBox())!];
  if (test.info().project.name === "movil") {
    expect(b.x, "una debajo de otra").toBe(a.x);
    expect(b.y).toBeGreaterThan(a.y);
    await sinScrollHorizontal(page);
  } else {
    expect(b.y, "una al lado de otra").toBe(a.y);
    expect(b.x).toBeGreaterThan(a.x);
  }
});
