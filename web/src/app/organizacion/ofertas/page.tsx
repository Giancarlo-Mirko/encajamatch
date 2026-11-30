import type { Metadata } from "next";
import { EnConstruccion } from "@/components/en-construccion";

export const metadata: Metadata = { title: "Mis ofertas" };

export default function Pagina() {
  return <EnConstruccion titulo="Mis ofertas" ticket="EM-13" />;
}
