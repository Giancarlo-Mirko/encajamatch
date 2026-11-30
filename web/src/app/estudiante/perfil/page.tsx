import type { Metadata } from "next";
import { EnConstruccion } from "@/components/en-construccion";

export const metadata: Metadata = { title: "Mi perfil" };

export default function Pagina() {
  return <EnConstruccion titulo="Mi perfil" ticket="EM-10" />;
}
