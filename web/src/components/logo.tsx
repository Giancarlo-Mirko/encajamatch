import Image from "next/image";
import Link from "next/link";
import { cn } from "@/lib/utils";

/** Isotipo + logotipo (docs/diseno.md §1). En la app el nombre es texto, no imagen. */
export function Logo({ className }: { className?: string }) {
  return (
    <Link href="/" className={cn("flex items-center gap-2", className)} aria-label="EncajaMatch, ir al inicio">
      <Image src="/isotipo.svg" alt="" width={24} height={24} unoptimized />
      <span className="text-lg font-bold tracking-tight">
        <span className="text-foreground">Encaja</span>
        <span className="text-primary">Match</span>
      </span>
    </Link>
  );
}
