// EM-24. Service worker mínimo: solo muestra /offline cuando una navegación falla por falta de red.
// No responde a ninguna otra petición, así que nada de /api ni de Supabase (datos personales) entra en la caché.
const CACHE = "encajamatch-v1";
const OFFLINE = "/offline";

self.addEventListener("install", (evento) => {
  evento.waitUntil(caches.open(CACHE).then((cache) => cache.add(OFFLINE)));
  self.skipWaiting();
});

self.addEventListener("activate", (evento) => {
  // Borra las cachés de versiones anteriores y toma el control de las pestañas abiertas.
  evento.waitUntil(
    caches
      .keys()
      .then((nombres) => Promise.all(nombres.filter((n) => n !== CACHE).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (evento) => {
  if (evento.request.mode !== "navigate") return;
  evento.respondWith(fetch(evento.request).catch(() => caches.match(OFFLINE)));
});
