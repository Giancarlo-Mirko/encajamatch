import type { ReactNode } from "react";
import { MarcoApp } from "@/components/marco-app";

export default function Layout({ children }: { children: ReactNode }) {
  return <MarcoApp rol="organizacion">{children}</MarcoApp>;
}
