"use client";

import { useState } from "react";
import { CircleAlert, SearchX } from "lucide-react";
import { EstadoVacio } from "@/components/estado-vacio";
import { GrillaBloques } from "@/components/grilla-bloques";
import { SelectorCatalogo } from "@/components/selector-catalogo";
import { SelectorUbicacion } from "@/components/selector-ubicacion";
import { TarjetaOferta } from "@/components/tarjeta-oferta";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

/** Datos de ejemplo, ficticios. */
const OFERTA = {
  id: "00000000-0000-4000-b000-000000000001",
  titulo: "Practicante de análisis de datos",
  organizacion: "Empresa Datos Demo SAC",
  verificada: true,
  etiquetas: ["Práctica preprofesional", "Remoto", "Tardes, 20 h"],
};

export function Demo() {
  const [bloques, setBloques] = useState<string[]>(["lun-tarde", "mar-tarde"]);
  const [ubigeo, setUbigeo] = useState<string | null>(null);
  const [habilidades, setHabilidades] = useState<string[]>(["excel"]);

  return (
    <>
      <section className="space-y-3">
        <h2 className="text-base font-semibold">Tarjeta de oferta (con y sin puntaje)</h2>
        <TarjetaOferta
          oferta={OFERTA}
          match={{
            puntaje: 82,
            desglose: { similitud: 0.74, obligatorias: 1, horario: 0.67, cercania: 1 },
            explicacion: "Coincides en 4 de 5 habilidades: Python, SQL, Excel y Git. Tu disponibilidad de tardes cubre el horario.",
            faltantes: ["Power BI"],
          }}
        />
        <TarjetaOferta oferta={{ ...OFERTA, titulo: "Voluntariado en alfabetización digital", verificada: false }} />
      </section>

      <section className="space-y-3">
        <h2 className="text-base font-semibold">Estado vacío</h2>
        <EstadoVacio
          icono={SearchX}
          titulo="No hay ofertas con esos filtros"
          descripcion="Prueba quitando alguno."
          accion={{ href: "/ofertas", texto: "Ver todas las ofertas" }}
        />
      </section>

      <form className="space-y-5 rounded-xl border bg-card p-4" onSubmit={(e) => e.preventDefault()}>
        <h2 className="text-base font-semibold">Formulario</h2>
        <div className="space-y-1.5">
          <Label htmlFor="demo-nombre">Nombre</Label>
          <Input id="demo-nombre" className="h-11 text-base" aria-invalid aria-describedby="demo-nombre-error" />
          <p id="demo-nombre-error" className="flex items-center gap-1 text-sm text-destructive">
            <CircleAlert className="size-4" aria-hidden /> El nombre es obligatorio.
          </p>
        </div>
        <div className="space-y-1.5">
          <Label aria-hidden>Ubicación</Label>
          <SelectorUbicacion id="demo-ubicacion" valor={ubigeo} onChange={setUbigeo} />
        </div>
        <div className="space-y-1.5">
          <Label aria-hidden>Habilidades</Label>
          <SelectorCatalogo
            id="demo-habilidades"
            etiqueta="Habilidades"
            opciones={[
              { slug: "excel", nombre: "Excel" },
              { slug: "python", nombre: "Python" },
              { slug: "sql", nombre: "SQL" },
              { slug: "power-bi", nombre: "Power BI" },
            ]}
            valor={habilidades}
            onChange={setHabilidades}
            placeholder="Busca una habilidad"
          />
        </div>
        <div className="space-y-1.5">
          <GrillaBloques valor={bloques} onChange={setBloques} />
        </div>
        <Button type="submit" className="h-11 w-full md:w-auto md:px-6">
          Guardar
        </Button>
      </form>
    </>
  );
}
