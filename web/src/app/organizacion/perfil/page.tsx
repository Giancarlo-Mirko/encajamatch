import type { Metadata } from "next";
import { EnConstruccion } from "@/components/en-construccion";

export const metadata: Metadata = { title: "Mi organización" };

export default function Pagina() {
  return <EnConstruccion titulo="Mi organización" ticket="EM-12" />;
}
