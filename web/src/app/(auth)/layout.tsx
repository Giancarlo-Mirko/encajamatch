import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { Logo } from "@/components/logo";
import { PANEL_DE_ROL, usuarioActual } from "@/lib/auth";

export default function LayoutAuth({ children }: { children: ReactNode }) {
  return (
    <main className="flex flex-1 flex-col items-center px-4 py-10">
      <Logo className="mb-8" />
      <div className="w-full max-w-md">{children}</div>
      <Suspense>
        <AlPanelSiHaySesion />
      </Suspense>
    </main>
  );
}

/** Con la sesión abierta no tiene sentido ingresar ni crear otra cuenta: va a su panel (EM-38). */
async function AlPanelSiHaySesion() {
  await connection(); // ver usuarioActual
  const usuario = await usuarioActual();
  if (usuario) redirect(PANEL_DE_ROL[usuario.rol]);
  return null;
}
