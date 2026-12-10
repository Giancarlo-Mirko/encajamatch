import type { Metadata } from "next";
import { BadgeCheck, TriangleAlert } from "lucide-react";
import { DatosDeCuenta } from "@/components/datos-de-cuenta";
import { exigirRol } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { FormularioOrganizacion } from "./formulario-organizacion";

export const metadata: Metadata = { title: "Mi organización" };

/** EM-12. Sin fila en `organizaciones`, el formulario sale vacío (con el nombre del registro) y al guardar la crea. */
export default async function Pagina() {
  const usuario = await exigirRol("organizacion");
  const supabase = await crearClienteServidor();
  const [{ data: organizacion }, { data: cuenta }] = await Promise.all([
    supabase
      .from("organizaciones")
      .select("nombre, tipo, ruc, descripcion, compromiso_datos_en, verificada")
      .eq("id", usuario.id)
      .maybeSingle(),
    supabase.from("perfiles").select("nombre").eq("id", usuario.id).single(),
  ]);

  return (
    <section className="mx-auto w-full max-w-3xl space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Mi organización</h1>
        <p className="text-muted-foreground">Con estos datos los estudiantes saben quién publica cada oferta.</p>
      </div>

      {organizacion?.verificada ? (
        <div className="flex gap-3 rounded-xl border border-exito/40 bg-exito/10 p-4 text-sm">
          <BadgeCheck className="size-5 shrink-0 text-exito" aria-hidden />
          <p>
            <strong className="block font-semibold">Organización verificada</strong>
            Ya puedes publicar ofertas.
          </p>
        </div>
      ) : (
        <div className="flex gap-3 rounded-xl border border-aviso/40 bg-aviso/10 p-4 text-sm">
          <TriangleAlert className="size-5 shrink-0 text-aviso" aria-hidden />
          <p>
            <strong className="block font-semibold">Cuenta pendiente de verificación</strong>
            Completa tus datos. Podrás publicar ofertas cuando el admin verifique tu organización; mientras tanto, puedes
            guardar borradores.
          </p>
        </div>
      )}

      <FormularioOrganizacion
        organizacionId={usuario.id}
        nombreDelRegistro={cuenta?.nombre ?? ""}
        organizacion={organizacion}
      />
      <DatosDeCuenta nombre={cuenta?.nombre ?? ""} />
    </section>
  );
}
