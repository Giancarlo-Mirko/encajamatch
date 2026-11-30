import type { Metadata } from "next";
import { EnConstruccion } from "@/components/en-construccion";

export const metadata: Metadata = { title: "Mi CV" };

export default function Pagina() {
  return <EnConstruccion titulo="Mi CV" ticket="EM-11" />;
}
