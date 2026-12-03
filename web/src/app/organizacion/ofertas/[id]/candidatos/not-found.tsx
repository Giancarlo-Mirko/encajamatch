import { SearchX } from "lucide-react";
import { EstadoVacio } from "@/components/estado-vacio";

/** notFound() de la página: la oferta no existe o es de otra organización. */
export default function NoEncontrada() {
  return (
    <div className="mx-auto w-full max-w-3xl">
      <EstadoVacio
        icono={SearchX}
        titulo="No encontramos esta oferta"
        descripcion="Puede que no exista o que sea de otra organización."
        accion={{ href: "/organizacion/ofertas", texto: "Ver mis ofertas" }}
      />
    </div>
  );
}
