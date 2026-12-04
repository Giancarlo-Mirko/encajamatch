import { LogOut } from "lucide-react";
import { cerrarSesion } from "@/app/(auth)/acciones";
import { cn } from "@/lib/utils";

/** Cierra la sesión y vuelve a "/". Sirve en Server y Client Components. */
export function BotonCerrarSesion({ className }: { className?: string }) {
  return (
    <form action={cerrarSesion}>
      <button
        type="submit"
        className={cn(
          "flex h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted",
          className,
        )}
      >
        <LogOut className="size-5" aria-hidden />
        Cerrar sesión
      </button>
    </form>
  );
}
