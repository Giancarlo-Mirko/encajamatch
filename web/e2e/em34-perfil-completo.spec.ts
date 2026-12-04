/** EM-34 · Qué tan completo está el perfil. Un test por criterio de docs/backlog.md. */
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";
import type { Database } from "../src/types/supabase";
import { CONTRASENA, registrarEstudiante, requiereSupabase, simularApi, sinScrollHorizontal } from "./utils";

test.beforeEach(requiereSupabase);

const RUTA = "/estudiante/perfil";
const barra = (page: Page) => page.getByRole("progressbar", { name: "Perfil completo" });

/** Guarda el perfil del estudiante directo en Supabase, con su sesión, como lo haría su navegador. */
async function guardarPerfil(email: string, datos: Partial<Database["public"]["Tables"]["estudiantes"]["Insert"]>) {
  const supabase = createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });
  const { data, error } = await supabase.auth.signInWithPassword({ email, password: CONTRASENA });
  expect(error).toBeNull();
  const fila = {
    id: data.user!.id,
    carrera: "ingenieria-de-sistemas",
    ciclo: 5,
    tipos_buscados: ["practica_preprofesional" as const],
    modalidades: ["remoto" as const],
    bloques: ["lun-manana"],
    ...datos,
  };
  expect((await supabase.from("estudiantes").insert(fila)).error).toBeNull();
}

test("Dado un estudiante nuevo, entonces ve la barra en 0 % y la lista de lo que le falta", async ({ page }) => {
  await registrarEstudiante(page);
  await page.goto(RUTA);

  await expect(barra(page)).toHaveAttribute("aria-valuenow", "0");
  await expect(page.getByText("Tu perfil está al 0 %.")).toBeVisible();
  for (const falta of ["los datos obligatorios", "tus habilidades", "tu ubicación", "tus horas por semana", "tu presentación"]) {
    await expect(page.getByRole("button", { name: falta, exact: true })).toBeVisible();
  }
  await expect(page.getByRole("link", { name: "tu CV", exact: true })).toHaveAttribute("href", "/estudiante/cv");

  // Cada cosa que falta lleva a su campo.
  await page.getByRole("button", { name: "tu presentación", exact: true }).click();
  await expect(page.getByRole("textbox", { name: "Presentación" })).toBeFocused();
});

test("Cuando guarda su presentación, el porcentaje sube sin recargar la página", async ({ page }) => {
  await simularApi(page);
  const email = await registrarEstudiante(page);
  await guardarPerfil(email, {}); // ya tiene los datos obligatorios: 1 de 6
  await page.goto(RUTA);
  await expect(page.getByText("Tu perfil está al 17 %.")).toBeVisible();

  // Una marca en la ventana: si la página se recargara, desaparecería.
  await page.evaluate(() => Object.assign(window, { sinRecargar: true }));
  await page.getByRole("textbox", { name: "Presentación" }).fill("Me interesa el análisis de datos.");
  await expect(page.getByText("Tu perfil está al 17 %."), "no cuenta lo que aún no se guarda").toBeVisible();
  await page.getByRole("button", { name: "Guardar perfil" }).click();

  await expect(page.getByText("Tu perfil está al 33 %.")).toBeVisible();
  await expect(barra(page)).toHaveAttribute("aria-valuenow", "33");
  await expect(page.getByRole("button", { name: "tu presentación", exact: true })).toHaveCount(0);
  expect(await page.evaluate(() => "sinRecargar" in window)).toBe(true);
});

test("Con todo completo, la barra está en verde y dice «Tu perfil está completo»", async ({ page }) => {
  const email = await registrarEstudiante(page);
  await guardarPerfil(email, {
    habilidades: ["python"],
    ubigeo: "040103",
    horas_disponibles: 20,
    presentacion: "Me interesa el análisis de datos.",
    cv_path: "cv-de-prueba/cv.pdf",
    consentimiento_cv_en: new Date().toISOString(),
  });
  await page.goto(RUTA);

  await expect(page.getByText("Tu perfil está completo.")).toBeVisible();
  await expect(barra(page)).toHaveAttribute("aria-valuenow", "100");
  const fondo = await barra(page).evaluate((el) => getComputedStyle(el.firstElementChild!).backgroundColor);
  expect(fondo, "verde de éxito (--exito, #15803D)").toBe("rgb(21, 128, 61)");
});

test("El porcentaje se lee en texto, no solo por el color", async ({ page }) => {
  const email = await registrarEstudiante(page);
  await guardarPerfil(email, { habilidades: ["python"], horas_disponibles: 20 });
  await page.goto(RUTA);

  // 3 de 6: el número está en el texto visible y en el valor accesible de la barra.
  await expect(page.getByText("Tu perfil está al 50 %.")).toBeVisible();
  await expect(barra(page)).toHaveAttribute("aria-valuetext", "50 %");
});

test("Se ve a 360 px sin scroll horizontal", async ({ page }) => {
  await registrarEstudiante(page);
  await page.goto(RUTA);
  await expect(barra(page)).toBeVisible();
  await sinScrollHorizontal(page);
});
