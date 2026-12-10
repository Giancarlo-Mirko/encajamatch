import type { CSSProperties } from "react";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Sin conexión", robots: { index: false } };

/*
 * Sin red, el CSS y el JavaScript de la app pueden no cargar: esta página se sirve sola desde la caché.
 * Por eso los estilos van en línea (colores de docs/diseno.md), el isotipo es un SVG en línea y
 * "Reintentar" es un enlace nativo que vuelve a pedir la URL actual.
 */
const ESTILOS: Record<string, CSSProperties> = {
  pagina: {
    position: "fixed",
    inset: 0,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    padding: 16,
    textAlign: "center",
    background: "#F8FAFC",
    color: "#0F172A",
    fontFamily: 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
  },
  titulo: { margin: 0, fontSize: 24, fontWeight: 700, letterSpacing: "-0.025em" },
  texto: { margin: 0, maxWidth: 320, color: "#475569" },
  boton: {
    marginTop: 8,
    height: 44,
    padding: "0 32px",
    border: 0,
    borderRadius: 12,
    background: "#4338CA",
    color: "#FFFFFF",
    font: "inherit",
    fontWeight: 500,
    cursor: "pointer",
    display: "inline-flex",
    alignItems: "center",
    textDecoration: "none",
  },
};

/** EM-24. La muestra public/sw.js cuando una navegación falla por falta de red. */
export default function Pagina() {
  return (
    <main style={ESTILOS.pagina}>
      <svg viewBox="0 0 48 48" width="56" height="56" aria-hidden>
        <rect x="4" y="4" width="26" height="26" rx="7" fill="#4338CA" />
        <rect x="18" y="18" width="26" height="26" rx="7" fill="#059669" />
        <rect x="18" y="18" width="12" height="12" rx="2.5" fill="#1E1B4B" />
      </svg>
      <h1 style={ESTILOS.titulo}>Sin conexión</h1>
      <p style={ESTILOS.texto}>Revisa tu internet e inténtalo de nuevo.</p>
      {/* href="" vuelve a pedir la URL actual, con su query (un <form> GET sin campos la borraba). */}
      <a href="" style={ESTILOS.boton}>
        Reintentar
      </a>
    </main>
  );
}
