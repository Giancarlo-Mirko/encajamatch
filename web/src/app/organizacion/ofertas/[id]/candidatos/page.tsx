import type { Metadata } from "next";
import { EnConstruccion } from "@/components/en-construccion";

export const metadata: Metadata = { title: "Candidatos sugeridos" };

export default function Pagina() {
  return <EnConstruccion titulo="Candidatos sugeridos" ticket="EM-21" />;
}
