import type { Metadata } from "next";
import { FormularioRegistro } from "../formularios";

export const metadata: Metadata = { title: "Crear cuenta" };

export default function Pagina() {
  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Crear cuenta</h1>
      <FormularioRegistro />
    </section>
  );
}
