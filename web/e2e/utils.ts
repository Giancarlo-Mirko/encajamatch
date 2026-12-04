/** Ayudantes compartidos de las pruebas E2E. Reglas: AGENTS.md → "Pruebas E2E (Playwright)". */
import { createServerClient } from "@supabase/ssr";
import { expect, test, type Page } from "@playwright/test";
import * as mocks from "../src/lib/mocks";

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const SUPABASE_CLAVE = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";

/** Usuarios del seed (supabase/seed.sql). Todos con la misma contraseña. */
export const USUARIOS = {
  estudiante: "estudiante1@encajamatch.test",
  organizacion: "ong.educa@encajamatch.test", // verificada
  organizacionPendiente: "asociacion.verde@encajamatch.test", // sin verificar
  admin: "admin@encajamatch.test",
} as const;
export const CONTRASENA = "Prueba123!";
export type RolDePrueba = keyof typeof USUARIOS;

/**
 * Inicia sesión sin pasar por la pantalla de login: lo hace contra Supabase y copia
 * al navegador las mismas cookies que dejaría la app.
 */
export async function iniciarSesion(page: Page, rol: RolDePrueba) {
  await copiarSesion(page, `como ${rol}`, (auth) =>
    auth.signInWithPassword({ email: USUARIOS[rol], password: CONTRASENA }),
  );
}

/**
 * Crea un estudiante nuevo, sin perfil, e inicia sesión con él. Para los tests que guardan datos:
 * así no dependen del seed ni de otros tests. Devuelve su correo (la contraseña es CONTRASENA).
 */
export async function registrarEstudiante(page: Page) {
  const email = `e2e.${test.info().project.name}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}@encajamatch.test`;
  await copiarSesion(page, "con un estudiante nuevo", (auth) =>
    auth.signUp({ email, password: CONTRASENA, options: { data: { rol: "estudiante", nombre: "Estudiante De Prueba" } } }),
  );
  return email;
}

/** Igual que registrarEstudiante, para una organización recién registrada (sin fila en organizaciones). */
export async function registrarOrganizacion(page: Page, nombre = "Organización De Prueba") {
  const email = `e2e.org.${test.info().project.name}.${Date.now()}.${Math.random().toString(36).slice(2, 8)}@encajamatch.test`;
  await copiarSesion(page, "con una organización nueva", (auth) =>
    auth.signUp({ email, password: CONTRASENA, options: { data: { rol: "organizacion", nombre } } }),
  );
  return email;
}

type Auth = ReturnType<typeof createServerClient>["auth"];

/** Abre la sesión contra Supabase y copia al navegador las mismas cookies que dejaría la app. */
async function copiarSesion(page: Page, quien: string, entrar: (auth: Auth) => Promise<{ error: Error | null }>) {
  const cookies: { name: string; value: string }[] = [];
  const supabase = createServerClient(SUPABASE_URL, SUPABASE_CLAVE, {
    cookies: {
      getAll: () => [],
      setAll: (nuevas) => nuevas.forEach(({ name, value }) => cookies.push({ name, value })),
    },
  });
  const { error } = await entrar(supabase.auth);
  if (error) throw new Error(`No se pudo iniciar sesión ${quien}: ${error.message}`);

  const baseURL = test.info().project.use.baseURL!;
  await page.context().addCookies(cookies.map((c) => ({ ...c, url: baseURL })));
}

/** Falla si la página es más ancha que la pantalla (criterio de 360 px). */
export async function sinScrollHorizontal(page: Page) {
  const desborde = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(desborde, "la página tiene scroll horizontal").toBeLessThanOrEqual(0);
}

/**
 * Simula la API de IA (Flask): intercepta /api/** y responde con los ejemplos del contrato
 * (src/lib/mocks.ts). Para probar un error, pásale la respuesta: simularApi(page, { status: 422 }).
 */
export async function simularApi(page: Page, respuesta?: { status: number; body?: unknown }) {
  await page.route("**/api/**", (route) => {
    if (respuesta) {
      const body = respuesta.body ?? (respuesta.status >= 400 ? { error: "Error simulado" } : {});
      return route.fulfill({ status: respuesta.status, json: body });
    }
    const ruta = new URL(route.request().url()).pathname;
    const json = ruta.startsWith("/api/match/estudiante")
      ? mocks.recomendaciones
      : ruta.startsWith("/api/match/ofertas")
        ? mocks.candidatos
        : ruta === "/api/health"
          ? { ok: true }
          : mocks.proceso;
    return route.fulfill({ json });
  });
}

/** ¿Está levantado Supabase local? En el CI siempre tiene que estarlo. */
export async function supabaseDisponible() {
  if (!SUPABASE_URL || !SUPABASE_CLAVE) return false;
  try {
    const r = await fetch(`${SUPABASE_URL}/auth/v1/health`, { headers: { apikey: SUPABASE_CLAVE } });
    return r.ok;
  } catch {
    return false;
  }
}

/** Salta el test en local si no hay Supabase. En el CI no salta: falla, para no dar un verde falso. */
export async function requiereSupabase() {
  test.skip(!process.env.CI && !(await supabaseDisponible()), "Supabase local no está levantado (npx supabase start)");
}
