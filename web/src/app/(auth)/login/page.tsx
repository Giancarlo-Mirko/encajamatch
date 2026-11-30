import type { Metadata } from "next";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { FormularioLogin } from "../formularios";

export const metadata: Metadata = { title: "Iniciar sesión" };

export default function Pagina({ searchParams }: PageProps<"/login">) {
  return (
    <section className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight">Iniciar sesión</h1>
      {/* ?volver= es un dato de la petición: se lee dentro de un <Suspense> (requisito de Cache Components). */}
      <Suspense fallback={<Skeleton className="h-64 w-full" />}>
        <LoginConVolver searchParams={searchParams} />
      </Suspense>
    </section>
  );
}

async function LoginConVolver({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { volver } = await searchParams;
  return <FormularioLogin volver={typeof volver === "string" ? volver : undefined} />;
}
