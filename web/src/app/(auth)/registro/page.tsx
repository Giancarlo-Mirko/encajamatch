import type { Metadata } from "next";
import { EnConstruccion } from "@/components/en-construccion";

export const metadata: Metadata = { title: "Crear cuenta" };

export default function Pagina() {
  return <EnConstruccion titulo="Crear cuenta" ticket="EM-9" />;
}
