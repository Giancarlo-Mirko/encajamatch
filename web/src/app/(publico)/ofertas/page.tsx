import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { Suspense, type ReactNode } from "react";
import { SearchX, SlidersHorizontal } from "lucide-react";
import { EstadoVacio } from "@/components/estado-vacio";
import { TarjetaOferta } from "@/components/tarjeta-oferta";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { MODALIDADES, TIPOS } from "@/app/organizacion/ofertas/oferta";
import { crearClienteServidor } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Ofertas" };

const POR_PAGINA = 12;

export default function Pagina({ searchParams }: PageProps<"/ofertas">) {
  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Ofertas</h1>
      {/* Lee searchParams y la sesión: va dentro de un <Suspense> (requisito de Cache Components). */}
      <Suspense fallback={<p className="text-muted-foreground">Cargando ofertas…</p>}>
        <Listado searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

type Filtros = { tipo: string; modalidad: string; carrera: string; departamento: string };

/** Lee la URL. Lo que no es válido se ignora: carrera y departamento van dentro de un filtro de PostgREST. */
function leerFiltros(sp: Record<string, string | string[] | undefined>) {
  const uno = (clave: string) => [sp[clave]].flat()[0] ?? "";
  const valido = (valor: string, ok: boolean) => (ok ? valor : "");
  const tipo = uno("tipo");
  const modalidad = uno("modalidad");
  const carrera = uno("carrera");
  const departamento = uno("departamento");
  const filtros: Filtros = {
    tipo: valido(tipo, Object.hasOwn(TIPOS, tipo)),
    modalidad: valido(modalidad, Object.hasOwn(MODALIDADES, modalidad)),
    carrera: valido(carrera, /^[a-z0-9]+(-[a-z0-9]+)*$/.test(carrera)),
    departamento: valido(departamento, /^\d{2}$/.test(departamento)),
  };
  return { filtros, pagina: Math.max(1, Number.parseInt(uno("pagina"), 10) || 1) };
}

/** La URL de una página del listado con los filtros activos (sin los vacíos). */
function enlace(filtros: Filtros, pagina: number) {
  const params = new URLSearchParams(Object.entries(filtros).filter(([, v]) => v));
  if (pagina > 1) params.set("pagina", String(pagina));
  const query = params.toString();
  return query ? `/ofertas?${query}` : "/ofertas";
}

async function Listado({ searchParams }: Pick<PageProps<"/ofertas">, "searchParams">) {
  const { filtros, pagina } = leerFiltros(await searchParams);
  // "Hoy" en Lima. connection(): la hora cambia en cada petición, así que no se prerenderiza.
  await connection();
  const hoy = new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" });

  const supabase = await crearClienteServidor();
  // El estado va explícito: la RLS deja a una organización ver sus borradores, pero aquí nunca salen.
  let consulta = supabase
    .from("ofertas")
    .select("id, titulo, tipo, modalidad, horas_semana, organizaciones(nombre, verificada), ubigeos(distrito, departamento)", {
      count: "exact",
    })
    .eq("estado", "publicada")
    .gte("fecha_limite", hoy);
  if (filtros.tipo) consulta = consulta.eq("tipo", filtros.tipo as keyof typeof TIPOS);
  if (filtros.modalidad) consulta = consulta.eq("modalidad", filtros.modalidad as keyof typeof MODALIDADES);
  // Una oferta sin carreras acepta cualquiera.
  if (filtros.carrera) consulta = consulta.or(`carreras.cs.{${filtros.carrera}},carreras.eq.{}`);
  // Los dos primeros dígitos del UBIGEO son el departamento (15 = Lima).
  if (filtros.departamento) consulta = consulta.like("ubigeo", `${filtros.departamento}%`);

  const desde = (pagina - 1) * POR_PAGINA;
  const [{ data: ofertas, count }, { data: carreras }, { data: capitales }] = await Promise.all([
    consulta
      .order("creado_en", { ascending: false })
      .order("id")
      .range(desde, desde + POR_PAGINA - 1),
    supabase.from("carreras").select("slug, nombre").order("nombre"),
    // Un distrito por departamento: el primero de su primera provincia (DD0101).
    supabase.from("ubigeos").select("codigo, departamento").like("codigo", "__0101").order("departamento"),
  ]);

  const total = count ?? 0;
  const paginas = Math.ceil(total / POR_PAGINA);
  const lista = ofertas ?? [];
  // Un enlace guardado puede apuntar a una página que ya no existe (vencieron ofertas): vuelve a la primera.
  // Fuera de rango PostgREST responde 416 sin el total, así que no se puede saber cuál es la última.
  if (pagina > 1 && lista.length === 0) redirect(enlace(filtros, 1));
  const activos = Object.values(filtros).filter(Boolean).length;

  return (
    <div className="grid gap-6 lg:grid-cols-[16rem_1fr] lg:items-start">
      {/* key: al cambiar la URL (por ejemplo, con "Limpiar") el formulario vuelve a mostrar sus valores. */}
      <PanelFiltros key={enlace(filtros, 1)} activos={activos}>
        <Selector nombre="tipo" etiqueta="Tipo" todos="Todos" valor={filtros.tipo} opciones={Object.entries(TIPOS)} />
        <Selector
          nombre="modalidad"
          etiqueta="Modalidad"
          todos="Todas"
          valor={filtros.modalidad}
          opciones={Object.entries(MODALIDADES)}
        />
        <Selector
          nombre="carrera"
          etiqueta="Carrera"
          todos="Todas"
          valor={filtros.carrera}
          opciones={(carreras ?? []).map((c) => [c.slug, c.nombre])}
        />
        <Selector
          nombre="departamento"
          etiqueta="Departamento"
          todos="Todos"
          valor={filtros.departamento}
          opciones={(capitales ?? []).map((u) => [u.codigo.slice(0, 2), u.departamento])}
        />
      </PanelFiltros>

      <section className="space-y-4" aria-labelledby="resultados">
        <h2 id="resultados" className="text-sm text-muted-foreground">
          {total === 1 ? "1 oferta" : `${total} ofertas`}
        </h2>
        {lista.length === 0 ? (
          <EstadoVacio
            icono={SearchX}
            titulo={activos ? "No hay ofertas con esos filtros" : "No hay ofertas vigentes"}
            descripcion={activos ? "Prueba quitando alguno." : "Vuelve pronto: las organizaciones publican cada semana."}
            accion={activos ? { href: "/ofertas", texto: "Ver todas las ofertas" } : undefined}
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2">
            {lista.map((o) => (
              <TarjetaOferta
                key={o.id}
                oferta={{
                  id: o.id,
                  titulo: o.titulo,
                  organizacion: o.organizaciones?.nombre ?? "",
                  verificada: o.organizaciones?.verificada ?? false,
                  etiquetas: [
                    o.tipo && TIPOS[o.tipo],
                    o.modalidad && MODALIDADES[o.modalidad],
                    o.ubigeos && `${o.ubigeos.distrito}, ${o.ubigeos.departamento}`,
                    o.horas_semana && `${o.horas_semana} h por semana`,
                  ].filter((e): e is string => Boolean(e)),
                }}
              />
            ))}
          </div>
        )}
        {paginas > 1 && (
          <nav aria-label="Paginación" className="flex items-center justify-between gap-2">
            {pagina > 1 ? (
              <Link href={enlace(filtros, pagina - 1)} className={buttonVariants({ variant: "outline", className: "h-11" })}>
                Anterior
              </Link>
            ) : (
              <span />
            )}
            <span className="text-sm text-muted-foreground">
              Página {pagina} de {paginas}
            </span>
            {pagina < paginas ? (
              <Link href={enlace(filtros, pagina + 1)} className={buttonVariants({ variant: "outline", className: "h-11" })}>
                Siguiente
              </Link>
            ) : (
              <span />
            )}
          </nav>
        )}
      </section>
    </div>
  );
}

/**
 * Un <form method="get"> (next/form): sin JavaScript también filtra. En móvil va plegado en "Filtros" (con cuántos hay activos)
 * para que los resultados se vean primero;
 * desde lg se ve siempre, donde el navegador permite abrir el <details> con CSS (::details-content).
 */
function PanelFiltros({ activos, children }: { activos: number; children: ReactNode }) {
  return (
    <details
      className="rounded-xl border bg-card supports-[selector(::details-content)]:lg:[&::details-content]:[content-visibility:visible]"
    >
      <summary className="flex h-11 cursor-pointer items-center gap-2 px-4 font-medium supports-[selector(::details-content)]:lg:hidden">
        <SlidersHorizontal className="size-4" aria-hidden />
        <span>Filtros</span>
        {activos > 0 && (
          <Badge className="ml-auto">
            {activos}
            <span className="sr-only"> activos</span>
          </Badge>
        )}
      </summary>
      <Form action="/ofertas" className="space-y-4 p-4 pt-2 lg:pt-4">
        {children}
        <div className="grid gap-2">
          <Button type="submit" className="h-11">
            Filtrar
          </Button>
          {activos > 0 && (
            <Link href="/ofertas" className={buttonVariants({ variant: "ghost", className: "h-11" })}>
              Limpiar filtros
            </Link>
          )}
        </div>
      </Form>
    </details>
  );
}

const SELECT =
  "h-11 w-full rounded-lg border border-input bg-transparent px-2.5 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 dark:bg-input/30";

function Selector({
  nombre,
  etiqueta,
  todos,
  valor,
  opciones,
}: {
  nombre: string;
  etiqueta: string;
  todos: string;
  valor: string;
  opciones: [string, string][];
}) {
  // El <select> va dentro del <label>: no necesita id (Next puede conservar otra copia de la página).
  return (
    <label className="block space-y-1.5">
      <span className="block text-sm leading-none font-medium">{etiqueta}</span>
      <select name={nombre} defaultValue={valor} className={SELECT}>
        <option value="">{todos}</option>
        {opciones.map(([v, texto]) => (
          <option key={v} value={v}>
            {texto}
          </option>
        ))}
      </select>
    </label>
  );
}
