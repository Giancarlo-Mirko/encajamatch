/** EM-24 · PWA instalable. Un test por criterio de docs/backlog.md. */
import { expect, test, type Page } from "@playwright/test";
import { iniciarSesion, requiereSupabase, simularApi } from "./utils";

test.beforeEach(requiereSupabase);

/** Abre la página y espera a que el service worker la controle (para entonces /offline ya está en la caché). */
async function conServiceWorker(page: Page, ruta = "/") {
  await page.goto(ruta);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await expect.poll(() => page.evaluate(() => Boolean(navigator.serviceWorker.controller))).toBe(true);
}

test("En producción, Chrome (Android y escritorio) ofrece instalar la app, y esta se abre en su propia ventana", async ({
  page,
}) => {
  await conServiceWorker(page);

  // El mismo chequeo que hace Chrome antes de ofrecer "Instalar" (DevTools → Application → Manifest).
  const cdp = await page.context().newCDPSession(page);
  const { installabilityErrors } = await cdp.send("Page.getInstallabilityErrors");
  expect(installabilityErrors).toEqual([]);

  // Se abre en su propia ventana, con los colores de la marca y un ícono maskable para Android.
  const manifest = await (await page.request.get("/manifest.webmanifest")).json();
  expect(manifest).toMatchObject({ display: "standalone", start_url: "/", theme_color: "#4338CA" });
  expect(manifest.icons).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ sizes: "192x192", purpose: "any" }),
      expect.objectContaining({ sizes: "512x512", purpose: "any" }),
      expect.objectContaining({ sizes: "512x512", purpose: "maskable" }),
    ]),
  );
  for (const { src } of manifest.icons) {
    const icono = await page.request.get(src);
    expect(icono.headers()["content-type"], src).toBe("image/png");
  }
});

test("Sin conexión, al navegar se muestra /offline en lugar del error del navegador", async ({ page }) => {
  await conServiceWorker(page);
  await page.context().setOffline(true);
  await page.goto("/ofertas");
  await expect(page.getByRole("heading", { name: "Sin conexión" })).toBeVisible();
  await expect(page.getByText("Revisa tu internet e inténtalo de nuevo.")).toBeVisible();

  // Vuelve la red: "Reintentar" carga la página que se pidió.
  await page.context().setOffline(false);
  // Es un enlace a la misma URL (EM-38): así conserva los parámetros, sin depender de JavaScript.
  await page.getByRole("link", { name: "Reintentar" }).click();
  await expect(page.getByRole("heading", { name: "Ofertas", level: 1 })).toBeVisible();
});

test("En DevTools → Application → Cache Storage no hay respuestas de /api ni de Supabase", async ({ page }) => {
  await simularApi(page);
  await iniciarSesion(page, "estudiante");
  await conServiceWorker(page, "/ofertas");

  // Navega por páginas con datos y pide a Flask y a Supabase desde el navegador.
  await page.goto("/estudiante/postulaciones");
  await page.goto("/ofertas/00000000-0000-4000-b000-000000000002");
  const respuestas = await page.evaluate(
    async ([supabase, clave]) => [
      (await fetch("/api/health")).status,
      (await fetch(`${supabase}/rest/v1/carreras?select=slug`, { headers: { apikey: clave } })).status,
    ],
    [process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!],
  );
  expect(respuestas).toEqual([200, 200]);

  // En la caché solo está /offline.
  const guardadas = await page.evaluate(async () => {
    const urls: string[] = [];
    for (const nombre of await caches.keys()) {
      for (const peticion of await (await caches.open(nombre)).keys()) urls.push(new URL(peticion.url).pathname);
    }
    return urls;
  });
  expect(guardadas).toEqual(["/offline"]);
});
