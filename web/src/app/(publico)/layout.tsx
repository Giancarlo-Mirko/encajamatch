import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/logo";
import { buttonVariants } from "@/components/ui/button";

export default function LayoutPublico({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-full flex-1 flex-col">
      <header className="border-b bg-card">
        <div className="mx-auto flex h-14 w-full max-w-5xl items-center justify-between gap-2 px-4">
          <Logo />
          <nav aria-label="Navegación principal" className="flex items-center gap-1">
            <Link href="/ofertas" className={buttonVariants({ variant: "ghost", className: "h-11 px-3" })}>
              Ofertas
            </Link>
            <Link href="/login" className={buttonVariants({ className: "h-11 px-4" })}>
              Ingresar
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-8">{children}</main>
    </div>
  );
}
