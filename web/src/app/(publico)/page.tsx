import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function Inicio() {
  return (
    <section className="space-y-6 py-6 md:py-16">
      <h1 className="max-w-2xl text-3xl font-bold tracking-tight md:text-5xl">
        Prácticas y voluntariados que encajan contigo
      </h1>
      <p className="max-w-xl text-base text-muted-foreground md:text-lg">
        Ofertas con horario, modalidad y actividades claras, y recomendaciones que te explican por qué encajas.
      </p>
      <div className="flex flex-col gap-3 sm:flex-row">
        <Link href="/ofertas" className={buttonVariants({ className: "h-11 px-6" })}>
          Ver ofertas
        </Link>
        <Link href="/registro" className={buttonVariants({ variant: "outline", className: "h-11 px-6" })}>
          Crear cuenta
        </Link>
      </div>
    </section>
  );
}
