import type { Metadata } from "next";
import { EnConstruccion } from "@/components/en-construccion";

export const metadata: Metadata = { title: "Recomendadas para ti" };

export default function Pagina() {
  return <EnConstruccion titulo="Recomendadas para ti" ticket="EM-20" />;
}
