import type { Metadata } from "next";
import { EnConstruccion } from "@/components/en-construccion";

export const metadata: Metadata = { title: "Editar oferta" };

export default function Pagina() {
  return <EnConstruccion titulo="Editar oferta" ticket="EM-13" />;
}
