/** EM-23 · Gestionar postulaciones. Un test por criterio de docs/backlog.md. */
import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";
import type { Database } from "../src/types/supabase";
import { CONTRASENA, USUARIOS, iniciarSesion, requiereSupabase, sinScrollHorizontal } from "./utils";

test.beforeEach(requiereSupabase);

const cliente = () =>
  createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });

/** Cliente de Supabase con la sesión de esa cuenta, como lo tendría su navegador. */
async function entrar(email: string) {
  const supabase = cliente();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password: CONTRASENA });
  if (error) throw error;
  return { supabase, id: data.user.id };
}

const marca = () => `${test.info().project.name} ${Date.now()} ${Math.random().toString(36).slice(2, 6)}`;

/** Oferta nueva y publicada de ONG Educa (USUARIOS.organizacion): así la lista solo tiene a los postulantes del test. */
async function ofertaNueva() {
  const org = await entrar(USUARIOS.organizacion);
  const { data, error } = await org.supabase
    .from("ofertas")
    .insert({
      organizacion_id: org.id,
      tipo: "voluntariado",
      titulo: `Postulaciones E2E ${marca()}`,
      actividades: "Actividades de prueba.",
      responsabilidades: "Responsabilidades de prueba.",
      bloques: ["sab-manana"],
      horas_semana: 6,
      fecha_inicio: "2027-03-01",
      duracion_meses: 2,
      modalidad: "remoto",
      fecha_limite: "2027-06-30",
      estado: "publicada",
    })
    .select("id")
    .single();
  expect(error).toBeNull();
  return { org, id: data!.id, url: `/organizacion/ofertas/${data!.id}/postulaciones` };
}

/** Un estudiante nuevo, con perfil y un CV subido de verdad a Storage, que postula a la oferta. */
async function postulante(ofertaId: string) {
  const nombre = `Postulante ${marca()}`;
  const supabase = cliente();
  const { data: alta, error } = await supabase.auth.signUp({
    email: `e2e.em23.${Date.now()}.${Math.random().toString(36).slice(2, 8)}@encajamatch.test`,
    password: CONTRASENA,
    options: { data: { rol: "estudiante", nombre } },
  });
  expect(error).toBeNull();
  const id = alta.user!.id;
  const cv_path = `${id}/cv.pdf`;
  const pdf = Buffer.from("%PDF-1.4\n%%EOF\n");
  expect((await supabase.storage.from("cvs").upload(cv_path, pdf, { contentType: "application/pdf" })).error).toBeNull();
  expect(
    (
      await supabase
        .from("estudiantes")
        .insert({ id, carrera: "administracion", ciclo: 7, cv_path, consentimiento_cv_en: new Date().toISOString() })
    ).error,
  ).toBeNull();
  expect((await supabase.from("postulaciones").insert({ estudiante_id: id, oferta_id: ofertaId })).error).toBeNull();
  return { nombre, cv_path };
}

test("Solo se ofrecen las transiciones válidas: enviada → en_revision → aceptada | rechazada", async ({ page }) => {
  const oferta = await ofertaNueva();
  const [a, b] = [await postulante(oferta.id), await postulante(oferta.id)];
  await iniciarSesion(page, "organizacion");
  await page.goto(oferta.url);

  for (const [quien, final, texto] of [
    [a, "Aceptar", "Aceptada"],
    [b, "Rechazar", "Rechazada"],
  ] as const) {
    const fila = page.getByRole("listitem", { name: quien.nombre });
    await expect(fila.getByText("Administración · ciclo 7")).toBeVisible();

    // enviada: solo "Pasar a revisión".
    await expect(fila.getByText("Enviada", { exact: true })).toBeVisible();
    await expect(fila.getByRole("button", { name: "Aceptar" })).toHaveCount(0);
    await expect(fila.getByRole("button", { name: "Rechazar" })).toHaveCount(0);
    await fila.getByRole("button", { name: "Pasar a revisión" }).click();

    // en_revision: "Aceptar" o "Rechazar".
    await expect(fila.getByText("En revisión", { exact: true })).toBeVisible();
    await expect(fila.getByRole("button", { name: "Pasar a revisión" })).toHaveCount(0);
    await expect(fila.getByRole("button", { name: "Aceptar" })).toBeVisible();
    await fila.getByRole("button", { name: final }).click();

    // Estado final: sin botones de estado, solo "Ver CV". Y sigue así al recargar.
    await expect(fila.getByText(texto, { exact: true })).toBeVisible();
    await page.reload();
    await expect(fila.getByText(texto, { exact: true })).toBeVisible();
    await expect(fila.getByRole("button")).toHaveText(["Ver CV"]);
  }
  await sinScrollHorizontal(page);
});

test("La organización solo ve las postulaciones de sus propias ofertas (RLS)", async ({ page }) => {
  const oferta = await ofertaNueva();
  const { cv_path } = await postulante(oferta.id);

  // La dueña sí la ve.
  expect((await oferta.org.supabase.from("postulaciones").select("id").eq("oferta_id", oferta.id)).data).toHaveLength(1);

  // Otra organización no ve la página, ni las filas, ni el CV, ni puede cambiar el estado.
  await iniciarSesion(page, "organizacionPendiente");
  await page.goto(oferta.url);
  await expect(page.getByRole("heading", { name: "No encontramos esta oferta" })).toBeVisible();

  const otra = await entrar(USUARIOS.organizacionPendiente);
  expect((await otra.supabase.from("postulaciones").select("id").eq("oferta_id", oferta.id)).data).toEqual([]);
  const cambio = await otra.supabase.from("postulaciones").update({ estado: "aceptada" }).eq("oferta_id", oferta.id).select("id");
  expect(cambio.data).toEqual([]);
  expect((await otra.supabase.storage.from("cvs").createSignedUrl(cv_path, 60)).error).not.toBeNull();
});

test("La URL firmada del CV caduca (60 s como máximo)", async ({ page }) => {
  const oferta = await ofertaNueva();
  const { nombre } = await postulante(oferta.id);
  await iniciarSesion(page, "organizacion");
  await page.goto(oferta.url);

  // El CV se abre en otra pestaña; basta con ver la URL firmada que pide.
  const [peticion] = await Promise.all([
    page.context().waitForEvent("request", (r) => /\/storage\/v1\/object\/sign\/cvs\/.+\?token=/.test(r.url())),
    page.getByRole("button", { name: `Ver CV de ${nombre}` }).click(),
  ]);
  const token = new URL(peticion.url()).searchParams.get("token")!;
  const { iat, exp } = JSON.parse(Buffer.from(token.split(".")[1], "base64url").toString());
  expect(exp - iat).toBeGreaterThan(0);
  expect(exp - iat).toBeLessThanOrEqual(60);
});
