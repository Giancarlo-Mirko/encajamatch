import type { Metadata } from "next";
import { EnConstruccion } from "@/components/en-construccion";

export const metadata: Metadata = { title: "Iniciar sesión" };

export default function Pagina() {
  return <EnConstruccion titulo="Pantalla rota a propósito" ticket="EM-9" />;
}
