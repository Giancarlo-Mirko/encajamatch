import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Demo } from "./demo";

export const metadata: Metadata = { title: "Patrones", robots: { index: false } };

/** Catálogo de patrones de docs/diseno.md §5. Solo existe en desarrollo: npm run dev → /patrones */
export default function Patrones() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main className="mx-auto w-full max-w-3xl space-y-8 px-4 py-8">
      <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Patrones de EncajaMatch</h1>
      <Demo />
    </main>
  );
}
