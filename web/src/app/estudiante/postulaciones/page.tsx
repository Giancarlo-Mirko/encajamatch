import type { Metadata } from "next";
import { EnConstruccion } from "@/components/en-construccion";

export const metadata: Metadata = { title: "Mis postulaciones" };

export default function Pagina() {
  return <EnConstruccion titulo="Mis postulaciones" ticket="EM-22" />;
}
