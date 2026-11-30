import type { Metadata } from "next";
import { EnConstruccion } from "@/components/en-construccion";

export const metadata: Metadata = { title: "Detalle de la oferta" };

export default function Pagina() {
  return <EnConstruccion titulo="Detalle de la oferta" ticket="EM-14" />;
}
