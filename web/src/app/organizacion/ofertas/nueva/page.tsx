import type { Metadata } from "next";
import { EnConstruccion } from "@/components/en-construccion";

export const metadata: Metadata = { title: "Nueva oferta" };

export default function Pagina() {
  return <EnConstruccion titulo="Nueva oferta" ticket="EM-13" />;
}
