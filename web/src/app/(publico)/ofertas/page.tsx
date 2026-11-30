import type { Metadata } from "next";
import { EnConstruccion } from "@/components/en-construccion";

export const metadata: Metadata = { title: "Ofertas" };

export default function Pagina() {
  return <EnConstruccion titulo="Ofertas" ticket="EM-15" />;
}
