/** EM-22 · Postular a una oferta. Un test por criterio de docs/backlog.md. */
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";
import type { Database } from "../src/types/supabase";
import { CONTRASENA, USUARIOS, registrarEstudiante, requiereSupabase, sinScrollHorizontal } from "./utils";

/** Publicada y vigente, de ONG Educa Ejemplo (USUARIOS.organizacion). */
const ID_PUBLICADA = "00000000-0000-4000-b000-000000000002";
const PUBLICADA = `/ofertas/${ID_PUBLICADA}`;

test.beforeEach(requiereSupabase);

/** Cliente de Supabase con la sesión de esa cuenta, como lo tendría su navegador. */
async function entrar(email: string) {
  const supabase = createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });
  const { data, error } = await supabase.auth.signInWithPassword({ email, password: CONTRASENA });
  if (error) throw error;
  return { supabase, id: data.user.id };
}

/** Un estudiante nuevo con sesión en `page` y un CV registrado (la ruta basta: la RLS solo mira cv_path). */
async function estudianteConCv(page: Page) {
  const cuenta = await entrar(await registrarEstudiante(page));
  const { error } = await cuenta.supabase
    .from("estudiantes")
    .insert({ id: cuenta.id, cv_path: `${cuenta.id}/cv.pdf`, consentimiento_cv_en: new Date().toISOString() });
  expect(error).toBeNull();
  return cuenta;
}

test("No se puede postular dos veces a la misma oferta: el botón muestra «Ya postulaste»", async ({ page }) => {
  const { supabase, id } = await estudianteConCv(page);
  await page.goto(PUBLICADA);
  await page.getByRole("button", { name: "Postular", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "¿Postular a esta oferta?" })).toBeVisible();
  await page.getByRole("button", { name: "Sí, postular" }).click();
  await expect(page.getByRole("button", { name: "Ya postulaste" })).toBeDisabled();
  await expect(page.getByText("Enviamos tu postulación.")).toBeVisible();

  // Al volver a la oferta sigue igual.
  await page.reload();
  await expect(page.getByRole("button", { name: "Ya postulaste" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Postular", exact: true })).toHaveCount(0);

  // La base de datos es la última barrera: el unique rechaza la segunda postulación.
  const { error } = await supabase.from("postulaciones").insert({ estudiante_id: id, oferta_id: ID_PUBLICADA });
  expect(error?.code).toBe("23505");
});

test("No se puede postular a una oferta cerrada o vencida", async ({ page }) => {
  const org = await entrar(USUARIOS.organizacion);
  const marca = `${test.info().project.name} ${Date.now()}`;
  const base = {
    organizacion_id: org.id,
    tipo: "voluntariado" as const,
    actividades: "Actividades de prueba.",
    responsabilidades: "Responsabilidades de prueba.",
    bloques: ["sab-manana"],
    horas_semana: 6,
    fecha_inicio: "2027-03-01",
    duracion_meses: 2,
    modalidad: "remoto" as const,
    estado: "publicada" as const,
  };
  const haceDosDias = new Date(Date.now() - 2 * 86_400_000).toISOString().slice(0, 10);
  const { data: ofertas, error } = await org.supabase
    .from("ofertas")
    .insert([
      { ...base, titulo: `Vencida E2E ${marca}`, fecha_limite: haceDosDias },
      { ...base, titulo: `Cerrada E2E ${marca}`, fecha_limite: "2027-06-30" },
    ])
    .select("id");
  expect(error).toBeNull();
  const [vencida, cerrada] = ofertas!.map((o) => o.id);
  expect((await org.supabase.from("ofertas").update({ estado: "cerrada" }).eq("id", cerrada)).error).toBeNull();

  const { supabase, id } = await estudianteConCv(page);
  await page.goto(`/ofertas/${vencida}`);
  await expect(page.getByRole("button", { name: "Postulaciones cerradas" })).toBeDisabled();
  await expect(page.getByRole("button", { name: "Postular", exact: true })).toHaveCount(0);

  // Una oferta cerrada ya no es pública: el estudiante ni la ve.
  await page.goto(`/ofertas/${cerrada}`);
  await expect(page.getByRole("heading", { name: "No encontramos esta oferta" })).toBeVisible();

  // Y la RLS rechaza el insert directo en las dos.
  for (const oferta_id of [vencida, cerrada]) {
    const { error: rechazo } = await supabase.from("postulaciones").insert({ estudiante_id: id, oferta_id });
    expect(rechazo?.code).toBe("42501");
  }
});

test("Sin un CV subido, se muestra «Sube tu CV para postular» con un enlace", async ({ page }) => {
  await registrarEstudiante(page);
  await page.goto(PUBLICADA);
  await expect(page.getByRole("button", { name: "Postular", exact: true })).toBeDisabled();
  await page.getByRole("link", { name: "Sube tu CV para postular" }).click();
  await expect(page).toHaveURL(/\/estudiante\/cv$/);
});

test("El estudiante ve el estado actualizado de cada postulación", async ({ page }) => {
  const { supabase, id } = await estudianteConCv(page);
  const { data: postulacion, error } = await supabase
    .from("postulaciones")
    .insert({ estudiante_id: id, oferta_id: ID_PUBLICADA })
    .select("id")
    .single();
  expect(error).toBeNull();

  const fila = page.getByRole("listitem").filter({ hasText: "Voluntariado en alfabetización digital" });
  await page.goto("/estudiante/postulaciones");
  await expect(fila.getByText("ONG Educa Ejemplo")).toBeVisible();
  await expect(fila.getByText("Enviada", { exact: true })).toBeVisible();
  await sinScrollHorizontal(page);

  // La organización la revisa y después la acepta.
  const org = await entrar(USUARIOS.organizacion);
  for (const [estado, texto] of [
    ["en_revision", "En revisión"],
    ["aceptada", "Aceptada"],
  ] as const) {
    expect((await org.supabase.from("postulaciones").update({ estado }).eq("id", postulacion!.id)).error).toBeNull();
    await page.reload();
    await expect(fila.getByText(texto, { exact: true })).toBeVisible();
  }
});
