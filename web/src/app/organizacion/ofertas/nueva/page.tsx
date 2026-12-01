import type { Metadata } from "next";
import { SinPerfilDeOrganizacion, cargarContexto } from "../contexto";
import { FormularioOferta } from "../formulario-oferta";

export const metadata: Metadata = { title: "Nueva oferta" };

export default async function Pagina() {
  const { usuario, organizacion, carreras, habilidades } = await cargarContexto();
  return (
    <section className="mx-auto w-full max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Nueva oferta</h1>
      {organizacion ? (
        <FormularioOferta
          organizacionId={usuario.id}
          verificada={organizacion.verificada}
          carreras={carreras}
          habilidades={habilidades}
        />
      ) : (
        <SinPerfilDeOrganizacion />
      )}
    </section>
  );
}
