import type { Metadata } from "next";
import { EnConstruccion } from "@/components/en-construccion";

export const metadata: Metadata = { title: "Administración" };

export default function Pagina() {
  return <EnConstruccion titulo="Administración" ticket="EM-25" />;
}
