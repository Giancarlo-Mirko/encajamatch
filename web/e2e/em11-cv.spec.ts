/** EM-11 · Subida de CV. Un test por criterio de docs/backlog.md. */
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";
import { CONTRASENA, registrarEstudiante, requiereSupabase, simularApi, sinScrollHorizontal } from "./utils";

const CON_MOCKS = process.env.NEXT_PUBLIC_USE_MOCKS === "true";
const CV_PRUEBA = path.join(__dirname, "fixtures", "cv-prueba.pdf");
const ESCANEADO = "Tu CV parece una imagen escaneada; sube un PDF con texto.";
/** Subir a Storage local puede tardar más que el timeout por defecto cuando corren varios workers. */
const SUBIDA = { timeout: 15_000 };

let correo: string;

test.beforeEach(async ({ page }) => {
  await requiereSupabase();
  await simularApi(page);
  correo = await registrarEstudiante(page);
  await page.goto("/estudiante/cv");
});

const selector = (page: Page) => page.getByLabel("Archivo PDF, hasta 2 MB");
const consentir = (page: Page) => page.getByRole("checkbox", { name: /Autorizo a EncajaMatch a guardar y analizar mi CV/ }).check();

/** Cliente de Supabase con la sesión del estudiante del test, para comprobar lo que quedó guardado. */
async function comoEstudiante() {
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });
  const { data, error } = await supabase.auth.signInWithPassword({ email: correo, password: CONTRASENA });
  if (error) throw error;
  return { supabase, id: data.user.id };
}

test("desde el perfil se llega a la página del CV", async ({ page }) => {
  await page.goto("/estudiante/perfil");
  await page.getByRole("link", { name: "Sube tu CV" }).click();
  await expect(page).toHaveURL(/\/estudiante\/cv$/);
  await expect(page.getByRole("heading", { name: "Mi CV", level: 1 })).toBeVisible();
});

test("Sin el consentimiento marcado, el botón de subir está deshabilitado", async ({ page }) => {
  await expect(page.getByRole("button", { name: "Subir CV" })).toBeDisabled();
  await expect(selector(page)).toBeDisabled();
  await sinScrollHorizontal(page);

  await consentir(page);
  await expect(page.getByRole("button", { name: "Subir CV" })).toBeEnabled();
  await expect(selector(page)).toBeEnabled();
});

test("Si el archivo no es PDF o pesa más de 2 MB, se rechaza con un mensaje claro", async ({ page }) => {
  await consentir(page);

  await selector(page).setInputFiles({ name: "cv.txt", mimeType: "text/plain", buffer: Buffer.from("No soy un PDF") });
  await expect(page.getByText("Tu CV tiene que ser un archivo PDF.")).toBeVisible();

  const pesado = Buffer.alloc(2 * 1024 * 1024 + 1);
  await selector(page).setInputFiles({ name: "cv.pdf", mimeType: "application/pdf", buffer: pesado });
  await expect(page.getByText("Tu CV pesa más de 2 MB. Sube un PDF más liviano.")).toBeVisible();

  // Aunque insista, no se sube.
  await page.getByRole("button", { name: "Subir CV" }).click();
  await expect(page.getByText("Tu CV pesa más de 2 MB. Sube un PDF más liviano.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Eliminar CV" })).toHaveCount(0);
});

test("Si la API responde 422, se muestra «Tu CV parece una imagen escaneada; sube un PDF con texto»", async ({ page }) => {
  test.skip(CON_MOCKS, "Con NEXT_PUBLIC_USE_MOCKS=true la web no llama a la API; en el CI va en false");
  await simularApi(page, { status: 422, body: { error: ESCANEADO } });
  await consentir(page);
  await selector(page).setInputFiles(CV_PRUEBA);
  await page.getByRole("button", { name: "Subir CV" }).click();
  await expect(page.getByText(ESCANEADO)).toBeVisible(SUBIDA);
  await expect(page.getByText("Estado: Error")).toBeVisible();
});

test("Al eliminar el CV se borran el archivo y cv_texto, y se regenera el embedding sin el CV", async ({ page }) => {
  await consentir(page);
  await selector(page).setInputFiles(CV_PRUEBA);
  await page.getByRole("button", { name: "Subir CV" }).click();
  await expect(page.getByText("Estado: Listo")).toBeVisible(SUBIDA);

  // La API está simulada: se deja el texto que habría extraído, para comprobar que se borra.
  const { supabase, id } = await comoEstudiante();
  await supabase.from("estudiantes").update({ cv_texto: "Texto de prueba del CV" }).eq("id", id).throwOnError();
  expect((await supabase.storage.from("cvs").list(id)).data).toHaveLength(1);

  const embedding = CON_MOCKS
    ? null
    : page.waitForRequest((r) => r.method() === "POST" && r.url().endsWith("/api/embeddings/estudiante"));
  await page.getByRole("button", { name: "Eliminar CV" }).click();
  await page.getByRole("dialog", { name: "¿Eliminar tu CV?" }).getByRole("button", { name: "Sí, eliminar" }).click();
  await embedding;
  await expect(page.getByText("Eliminamos tu CV.")).toBeVisible();

  const { data } = await supabase.from("estudiantes").select("cv_path, cv_texto, consentimiento_cv_en").eq("id", id).single();
  expect(data).toEqual({ cv_path: null, cv_texto: null, consentimiento_cv_en: null });
  expect((await supabase.storage.from("cvs").list(id)).data).toHaveLength(0);

  await page.reload();
  await expect(page.getByRole("button", { name: "Subir CV" })).toBeDisabled();
});
