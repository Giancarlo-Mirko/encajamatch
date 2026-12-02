import { SearchX } from "lucide-react";
import { EstadoVacio } from "@/components/estado-vacio";

/** notFound() de la página: la oferta no existe o quien la pide no puede verla (borrador ajeno). */
export default function NoEncontrada() {
  return (
    <div className="mx-auto w-full max-w-3xl">
      <EstadoVacio
        icono={SearchX}
        titulo="No encontramos esta oferta"
        descripcion="Puede que no exista o que ya no esté publicada."
        accion={{ href: "/ofertas", texto: "Ver ofertas" }}
      />
    </div>
  );
}
