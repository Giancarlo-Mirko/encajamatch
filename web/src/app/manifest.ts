import type { MetadataRoute } from "next";

/** EM-24. Íconos exportados de docs/marca/icono-app.svg (el logo cabe en la zona segura del maskable). */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "EncajaMatch",
    short_name: "EncajaMatch",
    description: "Prácticas y voluntariados que encajan contigo, con recomendaciones que explican por qué.",
    start_url: "/",
    display: "standalone",
    background_color: "#F8FAFC",
    theme_color: "#4338CA",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
