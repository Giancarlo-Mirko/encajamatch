import type { Metadata } from "next";
import { EnConstruccion } from "@/components/en-construccion";

export const metadata: Metadata = { title: "Postulaciones" };

export default function Pagina() {
  return <EnConstruccion titulo="Postulaciones" ticket="EM-23" />;
}
