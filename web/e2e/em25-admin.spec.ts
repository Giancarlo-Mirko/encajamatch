/** EM-25 · Panel de administración. Un test por criterio de docs/backlog.md. */
import { createClient } from "@supabase/supabase-js";
import { expect, test } from "@playwright/test";
import type { Database } from "../src/types/supabase";
import { CONTRASENA, USUARIOS, iniciarSesion, requiereSupabase, sinScrollHorizontal } from "./utils";

test.beforeEach(requiereSupabase);

const cliente = () =>
  createClient<Database>(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false },
  });

const marca = () => `${test.info().project.name} ${Date.now()} ${Math.random().toString(36).slice(2, 6)}`;

/** Oferta publicada de ONG Educa (verificada), con todo lo que exige publicar (EM-13). */
function oferta(organizacion_id: string, titulo: string) {
  return {
    organizacion_id,
    tipo: "voluntariado" as const,
    titulo,
    actividades: "Actividades de prueba.",
    responsabilidades: "Responsabilidades de prueba.",
    bloques: ["sab-manana"],
    horas_semana: 6,
    fecha_inicio: "2027-03-01",
    duracion_meses: 2,
    modalidad: "remoto" as const,
    fecha_limite: "2027-06-30",
    estado: "publicada" as const,
  };
}

test("Solo el rol admin puede entrar", async ({ page }) => {
  for (const [rol, inicio] of [
    ["estudiante", /\/estudiante\/perfil$/],
    ["organizacion", /\/organizacion\/perfil$/],
  ] as const) {
    await page.context().clearCookies();
    await iniciarSesion(page, rol);
    await page.goto("/admin");
    await expect(page, `${rol} vuelve a su inicio`).toHaveURL(inicio);
  }

  // Tampoco por la API: las RPC del admin rechazan a cualquier otro rol.
  const org = cliente();
  await org.auth.signInWithPassword({ email: USUARIOS.organizacionPendiente, password: CONTRASENA });
  const { data: propia } = await org.auth.getUser();
  const intento = await org.rpc("admin_verificar_organizacion", { p_id: propia.user!.id });
  expect(intento.error?.code).toBe("42501");

  await page.context().clearCookies();
  await iniciarSesion(page, "admin");
  await page.goto("/admin");
  await expect(page.getByRole("heading", { level: 1, name: "Administración" })).toBeVisible();
  await sinScrollHorizontal(page);
});

test("Dada una organización verificada, entonces ya puede publicar ofertas (EM-13)", async ({ page }) => {
  // Una organización nueva, con perfil y sin verificar (no la del seed: otros tests la necesitan pendiente).
  const nombre = `Fundación Verificable ${marca()}`.replace(/\d/g, "");
  const org = cliente();
  const { data, error } = await org.auth.signUp({
    email: `e2e.em25.${Date.now()}.${Math.random().toString(36).slice(2, 8)}@encajamatch.test`,
    password: CONTRASENA,
    options: { data: { rol: "organizacion", nombre } },
  });
  expect(error).toBeNull();
  const id = data.user!.id;
  const perfil = { id, nombre, tipo: "ong" as const, compromiso_datos_en: new Date().toISOString() };
  expect((await org.from("organizaciones").insert(perfil)).error).toBeNull();
  // Antes de verificarla, la RLS no la deja publicar.
  expect((await org.from("ofertas").insert(oferta(id, `Antes de verificar ${marca()}`))).error?.code).toBe("42501");

  await iniciarSesion(page, "admin");
  await page.goto("/admin");
  const fila = page.getByRole("listitem", { name: nombre });
  await expect(fila.getByText("ONG · Sin RUC")).toBeVisible();
  await fila.getByRole("button", { name: `Verificar ${nombre}` }).click();
  await expect(fila).toHaveCount(0);

  const { error: alPublicar } = await org.from("ofertas").insert(oferta(id, `Después de verificar ${marca()}`));
  expect(alPublicar, "ya puede publicar").toBeNull();
});

test("Una oferta despublicada desaparece del listado y de las recomendaciones", async ({ page }) => {
  const ong = cliente();
  const { data } = await ong.auth.signInWithPassword({ email: USUARIOS.organizacion, password: CONTRASENA });
  const titulo = `Oferta a despublicar ${marca()}`;
  const { data: nueva, error } = await ong.from("ofertas").insert(oferta(data.user!.id, titulo)).select("id").single();
  expect(error).toBeNull();

  // Está en el listado público…
  await page.goto("/ofertas");
  await expect(page.getByRole("heading", { name: titulo })).toBeVisible();

  // …el admin la busca y la despublica, con confirmación…
  await iniciarSesion(page, "admin");
  await page.goto("/admin");
  await page.getByRole("searchbox", { name: "Buscar por título" }).fill(titulo);
  await page.getByRole("button", { name: "Buscar" }).click();
  await page.getByRole("button", { name: `Despublicar ${titulo}` }).click();
  await expect(page.getByRole("dialog", { name: "¿Despublicar esta oferta?" })).toBeVisible();
  await page.getByRole("button", { name: "Sí, despublicar" }).click();
  await expect(page.getByRole("listitem", { name: titulo })).toHaveCount(0);

  // …y deja de verse. Las recomendaciones salen de similitud_ofertas (EM-18), que filtra estado = 'publicada'.
  await page.context().clearCookies();
  await page.goto("/ofertas");
  await expect(page.getByRole("heading", { name: "Ofertas", level: 1 })).toBeVisible();
  await expect(page.getByRole("heading", { name: titulo })).toHaveCount(0);
  await page.goto(`/ofertas/${nueva!.id}`);
  await expect(page.getByRole("heading", { name: "No encontramos esta oferta" })).toBeVisible();
  const { data: fila } = await ong.from("ofertas").select("estado").eq("id", nueva!.id).single();
  expect(fila?.estado).toBe("despublicada");
});
