import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { cache, Suspense, type ReactNode } from "react";
import { BadgeCheck } from "lucide-react";
import { Seccion } from "@/components/formulario";
import { GrillaBloques } from "@/components/grilla-bloques";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { MODALIDADES, TIPOS } from "@/app/organizacion/ofertas/oferta";
import { usuarioActual } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";
import { Postular } from "./postular";

/**
 * Lee la oferta con la sesión de quien la pide: la RLS (EM-2) solo deja ver las publicadas,
 * las propias y, al admin, todas. Si no la ve, no existe para él. `cache` evita leerla dos veces
 * (metadata y página) en la misma petición.
 */
const cargarOferta = cache(async (id: string) => {
  // Supabase compara la expiración del token con la hora: sin esto, Next falla al prerenderizar con sesión.
  await connection();
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("ofertas")
    .select(
      "id, titulo, tipo, actividades, responsabilidades, carreras, ciclo_min, habilidades_obligatorias, habilidades_deseables, bloques, horas_semana, fecha_inicio, duracion_meses, modalidad, direccion, dias_presenciales, vacantes, fecha_limite, subvencion, beneficios, organizaciones(nombre, verificada), ubigeos(distrito, provincia, departamento)",
    )
    .eq("id", id)
    .maybeSingle();
  return data;
});

export async function generateMetadata({ params }: PageProps<"/ofertas/[id]">): Promise<Metadata> {
  const oferta = await cargarOferta((await params).id);
  return { title: oferta?.titulo ?? "Oferta no encontrada" };
}

export default function Pagina({ params }: PageProps<"/ofertas/[id]">) {
  return (
    // Lee params y la sesión: va dentro de un <Suspense> (requisito de Cache Components).
    <Suspense fallback={<p className="text-muted-foreground">Cargando la oferta…</p>}>
      <Detalle params={params} />
    </Suspense>
  );
}

async function Detalle({ params }: Pick<PageProps<"/ofertas/[id]">, "params">) {
  const { id } = await params;
  const oferta = await cargarOferta(id);
  if (!oferta) notFound();

  const supabase = await crearClienteServidor();
  const [usuario, habilidades, carreras] = await Promise.all([
    usuarioActual(),
    nombres(supabase, "habilidades", [...oferta.habilidades_obligatorias, ...oferta.habilidades_deseables]),
    nombres(supabase, "carreras", oferta.carreras),
  ]);
  const vencida = Boolean(oferta.fecha_limite && oferta.fecha_limite < hoyEnLima());
  const estudiante = usuario?.rol === "estudiante" ? await datosParaPostular(supabase, usuario.id, oferta.id) : null;
  const ubigeo = oferta.ubigeos;
  const chips = [
    oferta.tipo && TIPOS[oferta.tipo],
    oferta.modalidad && MODALIDADES[oferta.modalidad],
    oferta.horas_semana && `${oferta.horas_semana} h por semana`,
    oferta.duracion_meses && meses(oferta.duracion_meses),
  ].filter((c): c is string => Boolean(c));

  return (
    <article className="mx-auto w-full max-w-3xl space-y-6">
      <header className="space-y-3">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">{oferta.titulo}</h1>
        {oferta.organizaciones && (
          <p className="flex items-center gap-1.5 text-muted-foreground">
            {oferta.organizaciones.nombre}
            {oferta.organizaciones.verificada && (
              <BadgeCheck className="size-5 text-primary" aria-label="Organización verificada" />
            )}
          </p>
        )}
        {chips.length > 0 && (
          <ul className="flex flex-wrap gap-1.5" aria-label="Características">
            {chips.map((c) => (
              <li key={c}>
                <Badge variant="secondary" className="text-[13px]">
                  {c}
                </Badge>
              </li>
            ))}
          </ul>
        )}
        {/* La organización y el admin no postulan. */}
        {!usuario && vencida ? (
          <Button type="button" disabled className="h-11 w-full sm:w-auto sm:px-8">
            Postulaciones cerradas
          </Button>
        ) : !usuario ? (
          <Link
            href={`/login?volver=${encodeURIComponent(`/ofertas/${oferta.id}`)}`}
            className={buttonVariants({ className: "h-11 w-full sm:w-auto sm:px-8" })}
          >
            Postular
          </Link>
        ) : (
          estudiante && (
            <Postular
              estudianteId={usuario.id}
              ofertaId={oferta.id}
              titulo={oferta.titulo}
              tieneCv={Boolean(estudiante.cv)}
              yaPostulo={estudiante.postulo}
              vencida={vencida}
            />
          )
        )}
      </header>

      <Seccion titulo="Actividades y responsabilidades">
        <Datos>
          <Dato nombre="Actividades">{oferta.actividades}</Dato>
          <Dato nombre="Responsabilidades">{oferta.responsabilidades}</Dato>
        </Datos>
      </Seccion>

      <Seccion titulo="Perfil requerido">
        <Datos>
          <Dato nombre="Carreras">{oferta.carreras.length ? lista(oferta.carreras, carreras) : "Cualquier carrera"}</Dato>
          <Dato nombre="Desde el ciclo">{oferta.ciclo_min}</Dato>
          <Dato nombre="Habilidades obligatorias">
            {oferta.habilidades_obligatorias.length ? lista(oferta.habilidades_obligatorias, habilidades) : "Ninguna"}
          </Dato>
          <Dato nombre="Habilidades deseables">
            {oferta.habilidades_deseables.length ? lista(oferta.habilidades_deseables, habilidades) : "Ninguna"}
          </Dato>
        </Datos>
      </Seccion>

      <Seccion titulo="Horario">
        <GrillaBloques valor={oferta.bloques} soloLectura etiqueta="Horario" />
      </Seccion>

      <Seccion titulo="Ubicación">
        <Datos>
          <Dato nombre="Modalidad">{oferta.modalidad && MODALIDADES[oferta.modalidad]}</Dato>
          {ubigeo && (
            <Dato nombre="Distrito">{`${ubigeo.distrito}, ${ubigeo.provincia}, ${ubigeo.departamento}`}</Dato>
          )}
          <Dato nombre="Dirección">{oferta.direccion}</Dato>
          {oferta.modalidad === "hibrido" && <Dato nombre="Días presenciales por semana">{oferta.dias_presenciales}</Dato>}
        </Datos>
      </Seccion>

      <Seccion titulo="Condiciones">
        <Datos>
          <Dato nombre="Inicio">{fecha(oferta.fecha_inicio)}</Dato>
          <Dato nombre="Duración">{oferta.duracion_meses && meses(oferta.duracion_meses)}</Dato>
          <Dato nombre="Vacantes">{oferta.vacantes}</Dato>
          <Dato nombre="Postula hasta">{fecha(oferta.fecha_limite)}</Dato>
          <Dato nombre="Subvención mensual">
            {oferta.subvencion !== null
              ? new Intl.NumberFormat("es-PE", { style: "currency", currency: "PEN" }).format(oferta.subvencion)
              : "Sin subvención"}
          </Dato>
          <Dato nombre="Beneficios">{oferta.beneficios}</Dato>
        </Datos>
      </Seccion>
    </article>
  );
}

type Cliente = Awaited<ReturnType<typeof crearClienteServidor>>;

/** EM-22: si tiene CV y si ya postuló a esta oferta. */
async function datosParaPostular(supabase: Cliente, estudianteId: string, ofertaId: string) {
  const [{ data: fila }, { count }] = await Promise.all([
    supabase.from("estudiantes").select("cv_path").eq("id", estudianteId).maybeSingle(),
    supabase
      .from("postulaciones")
      .select("id", { count: "exact", head: true })
      .eq("estudiante_id", estudianteId)
      .eq("oferta_id", ofertaId),
  ]);
  return { cv: fila?.cv_path ?? null, postulo: (count ?? 0) > 0 };
}

const meses = (n: number) => `${n} ${n === 1 ? "mes" : "meses"}`;

/** "2026-12-02": la fecha de hoy en Lima, comparable con fecha_limite. */
const hoyEnLima = () => new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" });

/** Nombres del catálogo por slug: la oferta guarda slugs. */
async function nombres(supabase: Cliente, tabla: "habilidades" | "carreras", slugs: string[]) {
  if (!slugs.length) return new Map<string, string>();
  const { data } = await supabase.from(tabla).select("slug, nombre").in("slug", slugs);
  return new Map((data ?? []).map((f) => [f.slug, f.nombre]));
}

const lista = (slugs: string[], catalogo: Map<string, string>) => slugs.map((s) => catalogo.get(s) ?? s).join(", ");

/** "2027-01-04" → "4 de enero de 2027", sin que la zona horaria mueva el día. */
const fecha = (iso: string | null) =>
  iso && new Date(`${iso}T00:00:00Z`).toLocaleDateString("es-PE", { dateStyle: "long", timeZone: "UTC" });

function Datos({ children }: { children: ReactNode }) {
  return <dl className="grid gap-4 sm:grid-cols-2">{children}</dl>;
}

/** Un dato vacío (borrador incompleto) no se muestra. */
function Dato({ nombre, children }: { nombre: string; children: ReactNode }) {
  if (children === null || children === undefined || children === "") return null;
  return (
    <div className="space-y-1">
      <dt className="text-sm font-medium text-muted-foreground">{nombre}</dt>
      <dd className="whitespace-pre-line">{children}</dd>
    </div>
  );
}
