/** EM-35 · Accesos desde «Mis ofertas». Un test por criterio de docs/backlog.md. */
import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";
import type { Database, Enums } from "../src/types/supabase";
import { CONTRASENA, USUARIOS, iniciarSesion, requiereSupabase, simularApi, sinScrollHorizontal } from "./utils";

test.beforeEach(requiereSupabase);

const cliente = () =>
  createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });

async function entrar(email: string) {
  const supabase = cliente();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password: CONTRASENA });
  if (error) throw error;
  return { supabase, id: data.user.id };
}

const marca = () => `${test.info().project.name} ${Date.now()} ${Math.random().toString(36).slice(2, 6)}`;

/** Oferta nueva de ONG Educa (USUARIOS.organizacion). La RLS no deja crearla cerrada: se publica y luego se cierra. */
async function oferta(estado: Enums<"estado_oferta">) {
  const org = await entrar(USUARIOS.organizacion);
  const titulo = `Accesos E2E ${estado} ${marca()}`;
  const { data, error } = await org.supabase
    .from("ofertas")
    .insert({
      organizacion_id: org.id,
      tipo: "voluntariado",
      titulo,
      actividades: "Actividades de prueba.",
      responsabilidades: "Responsabilidades de prueba.",
      bloques: ["sab-manana"],
      horas_semana: 6,
      fecha_inicio: "2027-03-01",
      duracion_meses: 2,
      modalidad: "remoto",
      fecha_limite: "2027-06-30",
      estado: estado === "borrador" ? "borrador" : "publicada",
    })
    .select("id")
    .single();
  expect(error).toBeNull();
  if (estado === "cerrada") await cerrar(org.supabase, data!.id);
  return { org, id: data!.id, titulo };
}

async function cerrar(supabase: ReturnType<typeof cliente>, id: string) {
  expect((await supabase.from("ofertas").update({ estado: "cerrada" }).eq("id", id)).error).toBeNull();
}

/** Un estudiante nuevo que postula a la oferta. La RLS pide un CV; basta la ruta, porque aquí nadie lo abre. */
async function postular(ofertaId: string) {
  const supabase = cliente();
  const { data, error } = await supabase.auth.signUp({
    email: `e2e.em35.${Date.now()}.${Math.random().toString(36).slice(2, 8)}@encajamatch.test`,
    password: CONTRASENA,
    options: { data: { rol: "estudiante", nombre: `Postulante ${marca()}` } },
  });
  expect(error).toBeNull();
  const id = data.user!.id;
  expect((await supabase.from("estudiantes").insert({ id, carrera: "administracion", ciclo: 7, cv_path: `${id}/cv.pdf`, consentimiento_cv_en: new Date().toISOString() })).error).toBeNull();
  expect((await supabase.from("postulaciones").insert({ estudiante_id: id, oferta_id: ofertaId })).error).toBeNull();
}

test("Cada oferta que no es borrador enlaza a «Postulantes» con el número de postulaciones, y el enlace lleva a su página", async ({
  page,
}) => {
  const publicada = await oferta("publicada");
  await postular(publicada.id);
  await postular(publicada.id);
  // Una oferta cerrada puede tener postulaciones que responder.
  const cerrada = await oferta("publicada");
  await postular(cerrada.id);
  await cerrar(cerrada.org.supabase, cerrada.id);

  await iniciarSesion(page, "organizacion");
  await page.goto("/organizacion/ofertas");
  await expect(page.getByRole("link", { name: `Postulantes (1) de ${cerrada.titulo}` })).toBeVisible();
  await page.getByRole("link", { name: `Postulantes (2) de ${publicada.titulo}` }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Postulaciones" })).toBeVisible({ timeout: 15_000 });
  await expect(page).toHaveURL(`/organizacion/ofertas/${publicada.id}/postulaciones`);
});

test("Cada oferta publicada enlaza a «Candidatos», y el enlace lleva a su página", async ({ page }) => {
  const publicada = await oferta("publicada");
  const cerrada = await oferta("cerrada");
  await simularApi(page);
  await iniciarSesion(page, "organizacion");
  await page.goto("/organizacion/ofertas");

  await expect(page.getByRole("link", { name: `Postulantes (0) de ${cerrada.titulo}` })).toBeVisible();
  await expect(page.getByRole("link", { name: `Candidatos de ${cerrada.titulo}` })).toHaveCount(0);
  await page.getByRole("link", { name: `Candidatos de ${publicada.titulo}` }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Candidatos sugeridos" })).toBeVisible({ timeout: 15_000 });
  await expect(page).toHaveURL(`/organizacion/ofertas/${publicada.id}/candidatos`);
});

test("Un borrador no muestra ninguno de los dos enlaces", async ({ page }) => {
  const borrador = await oferta("borrador");
  await iniciarSesion(page, "organizacion");
  await page.goto("/organizacion/ofertas");

  await expect(page.getByRole("link", { name: `Editar ${borrador.titulo}` })).toBeVisible();
  await expect(page.getByRole("link", { name: new RegExp(`^Postulantes .* de ${borrador.titulo}$`) })).toHaveCount(0);
  await expect(page.getByRole("link", { name: `Candidatos de ${borrador.titulo}` })).toHaveCount(0);
});

test("Se ve a 360 px sin scroll horizontal", async ({ page }) => {
  const publicada = await oferta("publicada");
  await iniciarSesion(page, "organizacion");
  await page.goto("/organizacion/ofertas");

  for (const nombre of [`Postulantes (0) de ${publicada.titulo}`, `Candidatos de ${publicada.titulo}`, `Editar ${publicada.titulo}`]) {
    const caja = await page.getByRole("link", { name: nombre }).boundingBox();
    expect(caja!.height, `${nombre}: objetivo táctil de 44 px como mínimo`).toBeGreaterThanOrEqual(44);
  }
  await sinScrollHorizontal(page);
});
