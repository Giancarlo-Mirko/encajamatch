import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { BadgeCheck, SearchX } from "lucide-react";
import { TIPOS } from "@/app/organizacion/ofertas/oferta";
import { EstadoVacio } from "@/components/estado-vacio";
import { Seccion } from "@/components/formulario";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { exigirRol } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { Despublicar, Verificar } from "./acciones";

export const metadata: Metadata = { title: "Administración" };

const MAX_OFERTAS = 50;
const TIPO_ORGANIZACION = { empresa: "Empresa", ong: "ONG" } as const;

/**
 * EM-25. Solo el admin llega aquí (MarcoApp con rol "admin"). Lee con su sesión: la RLS de EM-2 le deja ver
 * todo, y las acciones van por las RPC `admin_*`, que vuelven a comprobar el rol.
 */
export default async function Pagina({ searchParams }: PageProps<"/admin">) {
  await exigirRol("admin");
  const q = String([(await searchParams).q].flat()[0] ?? "").trim();
  const supabase = await crearClienteServidor();

  let consulta = supabase
    .from("ofertas")
    .select("id, titulo, tipo, organizaciones(nombre)")
    .eq("estado", "publicada")
    .order("creado_en", { ascending: false })
    .limit(MAX_OFERTAS);
  // Los comodines de ILIKE (% y _) se quitan: el texto se busca tal cual.
  if (q) consulta = consulta.ilike("titulo", `%${q.replace(/[%_\\]/g, "")}%`);

  const [{ data: pendientes }, { data: ofertas }] = await Promise.all([
    supabase
      .from("organizaciones")
      .select("id, nombre, tipo, ruc, descripcion")
      .eq("verificada", false)
      .order("creado_en", { ascending: true }),
    consulta,
  ]);

  return (
    <section className="mx-auto w-full max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Administración</h1>

      <Seccion titulo="Organizaciones pendientes">
        {!pendientes?.length ? (
          <EstadoVacio icono={BadgeCheck} titulo="No hay organizaciones por verificar" />
        ) : (
          <ul className="space-y-3">
            {pendientes.map((o) => (
              <li key={o.id} aria-label={o.nombre} className="space-y-3 rounded-lg border p-4">
                <div className="space-y-1">
                  <h3 className="font-semibold leading-snug">{o.nombre}</h3>
                  <p className="text-sm text-muted-foreground">
                    {TIPO_ORGANIZACION[o.tipo]} · {o.ruc ? `RUC ${o.ruc}` : "Sin RUC"}
                  </p>
                  {o.descripcion && <p className="text-sm">{o.descripcion}</p>}
                </div>
                <Verificar id={o.id} nombre={o.nombre} />
              </li>
            ))}
          </ul>
        )}
      </Seccion>

      <Seccion titulo="Ofertas publicadas">
        <Form action="/admin" className="flex gap-2" role="search">
          <Input
            name="q"
            type="search"
            defaultValue={q}
            aria-label="Buscar por título"
            placeholder="Buscar por título"
            className="h-11 text-base"
          />
          <Button type="submit" variant="outline" className="h-11 px-5">
            Buscar
          </Button>
        </Form>
        {!ofertas?.length ? (
          <EstadoVacio
            icono={SearchX}
            titulo={q ? "No hay ofertas publicadas con ese título" : "No hay ofertas publicadas"}
            accion={q ? { href: "/admin", texto: "Ver todas" } : undefined}
          />
        ) : (
          <ul className="space-y-3">
            {ofertas.map((o) => (
              <li key={o.id} aria-label={o.titulo} className="space-y-3 rounded-lg border p-4">
                <div className="space-y-1">
                  <h3 className="font-semibold leading-snug">
                    <Link href={`/ofertas/${o.id}`} className="underline-offset-4 hover:underline">
                      {o.titulo}
                    </Link>
                  </h3>
                  <p className="text-sm text-muted-foreground">
                    {[o.organizaciones?.nombre, o.tipo && TIPOS[o.tipo]].filter(Boolean).join(" · ")}
                  </p>
                </div>
                <Despublicar id={o.id} titulo={o.titulo} />
              </li>
            ))}
          </ul>
        )}
        {ofertas?.length === MAX_OFERTAS && (
          <p className="text-sm text-muted-foreground">
            Se muestran las {MAX_OFERTAS} más recientes. Busca por título para encontrar otra.
          </p>
        )}
      </Seccion>
    </section>
  );
}
