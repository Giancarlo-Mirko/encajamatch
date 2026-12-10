/** EM-38 · Correcciones de la revisión de punta a punta. Un test por criterio de docs/backlog.md. */
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { expect, test, type Page } from "@playwright/test";
import type { Database } from "../src/types/supabase";
import { CONTRASENA, USUARIOS, iniciarSesion, registrarEstudiante, requiereSupabase, simularApi } from "./utils";

const CV_PRUEBA = path.join(__dirname, "fixtures", "cv-prueba.pdf");
/** Subir a Storage local puede tardar más que el timeout por defecto cuando corren varios workers. */
const SUBIDA = { timeout: 15_000 };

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

/** Una oferta publicada de ONG Educa Ejemplo (USUARIOS.organizacion), con los cambios indicados. */
async function crearOferta(cambios: Partial<Database["public"]["Tables"]["ofertas"]["Insert"]> = {}) {
  const org = await entrar(USUARIOS.organizacion);
  const { data, error } = await org.supabase
    .from("ofertas")
    .insert({
      organizacion_id: org.id,
      titulo: `Oferta EM-38 ${test.info().project.name} ${Date.now()}`,
      tipo: "voluntariado",
      actividades: "Actividades de prueba.",
      responsabilidades: "Responsabilidades de prueba.",
      bloques: ["sab-manana"],
      horas_semana: 6,
      fecha_inicio: "2027-03-01",
      duracion_meses: 2,
      modalidad: "remoto",
      fecha_limite: "2027-06-30",
      estado: "publicada",
      ...cambios,
    })
    .select("id")
    .single();
  expect(error).toBeNull();
  return { org, id: data!.id };
}

const subirCv = async (page: Page) => {
  await page.getByRole("checkbox", { name: /Autorizo a EncajaMatch a guardar y analizar mi CV/ }).check();
  await page.getByLabel("Archivo PDF, hasta 2 MB").setInputFiles(CV_PRUEBA);
  await page.getByRole("button", { name: "Subir CV" }).click();
  await expect(page.getByText("Estado: Listo")).toBeVisible(SUBIDA);
};

const menu = (page: Page) => page.getByRole("navigation", { name: "Navegación principal" });

test("Con la sesión abierta, /login y /registro llevan al panel", async ({ page }) => {
  await iniciarSesion(page, "admin");
  for (const ruta of ["/login", "/registro"]) {
    await page.goto(ruta);
    await expect(page).toHaveURL(/\/admin$/);
  }
});

test("Sin sesión, una ruta privada con parámetros vuelve a ella completa después de ingresar", async ({ page }) => {
  await page.goto("/organizacion/ofertas?desde=correo");
  await expect(page).toHaveURL(/\/login\?volver=%2Forganizacion%2Fofertas%3Fdesde%3Dcorreo$/);
});

test("La duración de una oferta de un mes dice «1 mes»", async ({ page }) => {
  const { id } = await crearOferta({ duracion_meses: 1 });
  await page.goto(`/ofertas/${id}`);
  await expect(page.getByRole("list", { name: "Características" }).getByText("1 mes", { exact: true })).toBeVisible();
  await expect(page.getByText("1 meses")).toHaveCount(0);
});

test("Sin sesión, una oferta vencida muestra «Postulaciones cerradas» en vez de «Postular»", async ({ page }) => {
  const haceDosDias = new Date(Date.now() - 2 * 86_400_000).toISOString().slice(0, 10);
  const { id } = await crearOferta({ fecha_limite: haceDosDias });
  await page.goto(`/ofertas/${id}`);
  await expect(page.getByRole("button", { name: "Postulaciones cerradas" })).toBeDisabled();
  await expect(page.getByRole("link", { name: "Postular" })).toHaveCount(0);
});

test("Un estudiante nuevo que sube el CV desde el perfil puede volver y guardar su perfil", async ({ page }) => {
  await simularApi(page);
  await registrarEstudiante(page);
  await page.goto("/estudiante/perfil");
  await page.getByRole("link", { name: "Sube tu CV" }).click();
  await subirCv(page);

  // Next conserva oculta la página del perfil, que creía que la fila no existía.
  await menu(page).getByRole("link", { name: "Perfil" }).click();
  await page.getByRole("combobox", { name: "Carrera" }).selectOption({ label: "Ingeniería de Sistemas" });
  await page.getByRole("combobox", { name: "Ciclo" }).selectOption("5");
  await page.getByRole("checkbox", { name: "Práctica preprofesional" }).check();
  await page.getByRole("checkbox", { name: "Remoto" }).check();
  await page.getByRole("button", { name: "Lunes en la mañana" }).click();
  await page.getByRole("spinbutton", { name: "Horas por semana" }).fill("20");
  await page.getByRole("button", { name: "Guardar perfil" }).click();
  await expect(page.getByText("Perfil guardado.")).toBeVisible();
});

test("Con solo el CV subido, la barra del perfil sigue pidiendo los datos obligatorios", async ({ page }) => {
  await simularApi(page);
  await registrarEstudiante(page);
  await page.goto("/estudiante/cv");
  await subirCv(page);
  await page.goto("/estudiante/perfil");
  const barra = page.getByRole("region", { name: "Qué tan completo está tu perfil" });
  await expect(barra.getByRole("button", { name: "los datos obligatorios" })).toBeVisible();
  await expect(barra.getByRole("progressbar")).toHaveAttribute("aria-valuenow", "17");
});

test("Una página del listado que ya no existe lleva a la última", async ({ page }) => {
  await page.goto("/ofertas?tipo=voluntariado&pagina=999");
  await expect(page).toHaveURL(/\/ofertas\?tipo=voluntariado(&pagina=\d+)?$/);
  await expect(page.getByRole("article").first()).toBeVisible();
});

test("Una subvención mayor que la que admite la BD se explica en el campo", async ({ page }) => {
  await iniciarSesion(page, "organizacion");
  await page.goto("/organizacion/ofertas/nueva");
  await page.getByRole("radio", { name: "Práctica profesional" }).check();
  await page.getByLabel("Subvención mensual (S/)").fill("1000000");
  await page.getByRole("button", { name: "Publicar", exact: true }).click();
  await expect(page.getByText("La subvención no puede pasar de S/ 999 999,99.")).toBeVisible();
});

test("Si los candidatos responden 409, se explica el motivo sin un «Reintentar» que no sirve", async ({ page }) => {
  const { id } = await crearOferta();
  await simularApi(page, { status: 409, body: { error: "Esta oferta ya cerró sus postulaciones." } });
  await iniciarSesion(page, "organizacion");
  await page.goto(`/organizacion/ofertas/${id}/candidatos`);
  await expect(page.getByRole("alert").filter({ hasText: "Esta oferta ya cerró sus postulaciones." })).toBeVisible();
  await expect(page.getByRole("link", { name: "Ver mis ofertas" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Reintentar" })).toHaveCount(0);
});

test("La base de datos no deja saltarse un paso en el estado de una postulación", async ({ page }) => {
  const { org, id: ofertaId } = await crearOferta();
  const estudiante = await entrar(await registrarEstudiante(page));
  await estudiante.supabase
    .from("estudiantes")
    .insert({ id: estudiante.id, cv_path: `${estudiante.id}/cv.pdf`, consentimiento_cv_en: new Date().toISOString() })
    .throwOnError();
  const { data: postulacion } = await estudiante.supabase
    .from("postulaciones")
    .insert({ estudiante_id: estudiante.id, oferta_id: ofertaId })
    .select("id")
    .single()
    .throwOnError();

  const saltar = await org.supabase.from("postulaciones").update({ estado: "aceptada" }).eq("id", postulacion!.id);
  expect(saltar.error?.code).toBe("23514");
  for (const estado of ["en_revision", "aceptada"] as const) {
    expect((await org.supabase.from("postulaciones").update({ estado }).eq("id", postulacion!.id)).error).toBeNull();
  }
  const volver = await org.supabase.from("postulaciones").update({ estado: "enviada" }).eq("id", postulacion!.id);
  expect(volver.error?.code).toBe("23514");
});

test("«Reintentar» en la página sin conexión vuelve a pedir la misma URL, con sus parámetros", async ({ page }) => {
  await page.goto("/offline?tipo=voluntariado");
  await page.getByRole("link", { name: "Reintentar" }).click();
  await expect(page).toHaveURL(/\/offline\?tipo=voluntariado$/);
});
