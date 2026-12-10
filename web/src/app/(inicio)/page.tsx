import Link from "next/link";
import { connection } from "next/server";
import { Suspense } from "react";
import {
  BadgeCheck,
  Building2,
  Check,
  FileText,
  GraduationCap,
  LayoutDashboard,
  ShieldCheck,
  Sparkles,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { CabeceraPublica } from "@/components/cabecera-publica";
import { Logo } from "@/components/logo";
import { AnilloPuntaje, DesgloseMatch, TarjetaOferta } from "@/components/tarjeta-oferta";
import { Badge } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { MODALIDADES, TIPOS } from "@/app/organizacion/ofertas/oferta";
import { PANEL_DE_ROL, usuarioActual, type Usuario } from "@/lib/auth";
import { crearClienteServidor } from "@/lib/supabase/server";

/**
 * Landing (EM-37). Tiene su propia cabecera arriba, con o sin sesión: con sesión muestra «Mi panel»
 * y «Cerrar sesión» en vez del menú de la app. Lo que depende de la sesión o de la BD va en <Suspense>.
 */
export default function Inicio() {
  return (
    <>
      <Suspense fallback={<CabeceraPublica />}>
        <CabeceraSegunSesion />
      </Suspense>
      <main className="flex-1">
        <Portada />
        <OfertasRecientes />
        <ComoFunciona />
        <ParaQuien />
        <Privacidad />
        <Cierre />
      </main>
      <Pie />
    </>
  );
}

async function CabeceraSegunSesion() {
  await connection(); // ver usuarioActual
  return <CabeceraPublica usuario={await usuarioActual()} />;
}

const BOTON_GRANDE = "h-12 px-6 text-base";

function Portada() {
  return (
    <section className="border-b bg-linear-to-b from-secondary to-background">
      <div className="mx-auto grid max-w-6xl gap-12 px-4 py-12 md:grid-cols-[1.15fr_1fr] md:items-center md:py-20">
        <div className="space-y-6">
          <p className="inline-flex items-center gap-2 rounded-full border bg-card px-3 py-1 text-sm font-medium text-secondary-foreground">
            <Sparkles className="size-4" aria-hidden />
            Recomendaciones que se explican
          </p>
          <h1 className="text-4xl font-bold tracking-tight text-balance md:text-6xl">
            Prácticas y voluntariados que <span className="text-primary">encajan contigo</span>
          </h1>
          <p className="max-w-xl text-lg text-pretty text-muted-foreground">
            Ofertas con horario, modalidad y actividades claras. Te mostramos las que mejor encajan con tu perfil y te
            explicamos por qué.
          </p>
          <Suspense fallback={<Llamados />}>
            <LlamadosSegunSesion />
          </Suspense>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-muted-foreground">
            {["Gratis para estudiantes", "Organizaciones verificadas", "Tú decides quién ve tu perfil"].map((t) => (
              <li key={t} className="flex items-center gap-1.5">
                <Check className="size-4 text-primary" aria-hidden />
                {t}
              </li>
            ))}
          </ul>
        </div>
        <EjemploRecomendacion />
      </div>
    </section>
  );
}

async function LlamadosSegunSesion() {
  await connection(); // ver usuarioActual
  return <Llamados usuario={await usuarioActual()} />;
}

/** Sin sesión (y mientras carga): «Ver ofertas» y «Crear cuenta». Con sesión: «Ir a mi panel». */
function Llamados({ usuario }: { usuario?: Usuario | null }) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row">
      {usuario ? (
        <Link href={PANEL_DE_ROL[usuario.rol]} className={buttonVariants({ className: BOTON_GRANDE })}>
          <LayoutDashboard className="size-5" aria-hidden />
          Ir a mi panel
        </Link>
      ) : (
        <Link href="/ofertas" className={buttonVariants({ className: BOTON_GRANDE })}>
          Ver ofertas
        </Link>
      )}
      <Link
        href={usuario ? "/ofertas" : "/registro"}
        className={buttonVariants({ variant: "outline", className: `${BOTON_GRANDE} bg-card` })}
      >
        {usuario ? "Ver ofertas" : "Crear cuenta gratis"}
      </Link>
    </div>
  );
}

/** Una tarjeta de ejemplo con las piezas reales (anillo, desglose y explicación). No es una oferta de la BD. */
function EjemploRecomendacion() {
  return (
    <figure className="mx-auto w-full max-w-md">
      <div className="space-y-4 rounded-2xl border bg-card p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-sm font-medium text-primary">Recomendada para ti</p>
            <p className="mt-1 text-base font-semibold leading-snug">Practicante de análisis de datos</p>
            <p className="mt-0.5 flex items-center gap-1 text-sm text-muted-foreground">
              Empresa de ejemplo
              <BadgeCheck className="size-4 text-primary" aria-label="Organización verificada" />
            </p>
          </div>
          <AnilloPuntaje valor={87} />
        </div>
        <ul className="flex flex-wrap gap-1.5" aria-label="Características">
          {["Práctica preprofesional", "Híbrido", "20 h por semana"].map((e) => (
            <li key={e}>
              <Badge variant="secondary" className="text-[13px]">
                {e}
              </Badge>
            </li>
          ))}
        </ul>
        <DesgloseMatch desglose={{ similitud: 0.82, obligatorias: 1, horario: 0.75, cercania: 1 }} />
        <p className="rounded-lg bg-muted p-3 text-sm">
          Coincide en SQL, Excel y Python, las tres habilidades obligatorias. Su disponibilidad de tardes encaja con el
          horario de la oferta.
        </p>
      </div>
      <figcaption className="mt-3 text-center text-sm text-muted-foreground">
        Ejemplo de recomendación: puntaje, desglose y explicación
      </figcaption>
    </figure>
  );
}

function OfertasRecientes() {
  return (
    <section aria-labelledby="recientes" className="mx-auto max-w-6xl space-y-6 px-4 py-14 md:py-20">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-2">
          <h2 id="recientes" className="text-2xl font-bold tracking-tight md:text-3xl">
            Ofertas recientes
          </h2>
          <p className="text-muted-foreground">Publicadas por organizaciones de todo el Perú.</p>
        </div>
        <Link href="/ofertas" className={buttonVariants({ variant: "outline", className: "h-11 px-4" })}>
          Ver todas las ofertas
        </Link>
      </div>
      <Suspense fallback={<RecientesCargando />}>
        <ListaRecientes />
      </Suspense>
    </section>
  );
}

/** Las 3 últimas ofertas vigentes, con la misma consulta que /ofertas (EM-15). */
async function ListaRecientes() {
  // "Hoy" en Lima. connection(): la fecha cambia en cada petición, así que no se prerenderiza.
  await connection();
  const hoy = new Date().toLocaleDateString("en-CA", { timeZone: "America/Lima" });
  const supabase = await crearClienteServidor();
  const { data } = await supabase
    .from("ofertas")
    .select("id, titulo, tipo, modalidad, horas_semana, organizaciones(nombre, verificada)")
    .eq("estado", "publicada")
    .gte("fecha_limite", hoy)
    .order("creado_en", { ascending: false })
    .order("id")
    .limit(3);
  if (!data?.length) {
    return <p className="text-muted-foreground">Pronto habrá ofertas publicadas.</p>;
  }
  return (
    <div className="grid gap-4 md:grid-cols-3">
      {data.map((o) => (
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
              o.horas_semana && `${o.horas_semana} h por semana`,
            ].filter((e): e is string => Boolean(e)),
          }}
        />
      ))}
    </div>
  );
}

function RecientesCargando() {
  return (
    <div className="grid gap-4 md:grid-cols-3" aria-busy="true" aria-label="Cargando ofertas">
      {[1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-52 rounded-xl" />
      ))}
    </div>
  );
}

const PASOS: { icono: LucideIcon; titulo: string; texto: string }[] = [
  {
    icono: UserRound,
    titulo: "Crea tu perfil",
    texto: "Cuéntanos tu carrera, tus habilidades y tu horario, o sube tu CV y lo leemos por ti.",
  },
  {
    icono: Sparkles,
    titulo: "Recibe recomendaciones",
    texto: "Cada oferta trae un puntaje de 0 a 100, su desglose y una explicación en palabras simples.",
  },
  {
    icono: FileText,
    titulo: "Postula y sigue tu proceso",
    texto: "Postula en un clic y mira si tu postulación está enviada, en revisión, aceptada o rechazada.",
  },
];

function ComoFunciona() {
  return (
    <section aria-labelledby="como-funciona" className="border-y bg-card">
      <div className="mx-auto max-w-6xl space-y-10 px-4 py-14 md:py-20">
        <div className="max-w-2xl space-y-2">
          <h2 id="como-funciona" className="text-2xl font-bold tracking-tight md:text-3xl">
            Cómo funciona
          </h2>
          <p className="text-muted-foreground">Tres pasos, sin buscar a ciegas entre cientos de avisos.</p>
        </div>
        <ol className="grid gap-8 md:grid-cols-3">
          {PASOS.map(({ icono: Icono, titulo, texto }, i) => (
            <li key={titulo} className="space-y-3">
              <div className="flex items-center gap-3">
                <span className="grid size-11 place-items-center rounded-xl bg-secondary text-secondary-foreground">
                  <Icono className="size-5" aria-hidden />
                </span>
                <span className="text-sm font-semibold text-muted-foreground">Paso {i + 1}</span>
              </div>
              <h3 className="text-lg font-semibold">{titulo}</h3>
              <p className="text-muted-foreground">{texto}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

const PUBLICOS: { icono: LucideIcon; titulo: string; puntos: string[]; accion: string }[] = [
  {
    icono: GraduationCap,
    titulo: "Para estudiantes",
    puntos: [
      "Prácticas y voluntariados vigentes, con horario y modalidad claros",
      "Filtros por tipo, modalidad, carrera y departamento",
      "Sabes por qué encajas en una oferta y qué te falta",
    ],
    accion: "Crear cuenta de estudiante",
  },
  {
    icono: Building2,
    titulo: "Para organizaciones",
    puntos: [
      "Publica ofertas con el sello de organización verificada",
      "Candidatos sugeridos según qué tanto encajan con tu oferta",
      "Todas las postulaciones y su estado en un solo lugar",
    ],
    accion: "Publicar una oferta",
  },
];

function ParaQuien() {
  return (
    <section aria-label="Para quién es" className="mx-auto grid max-w-6xl gap-4 px-4 py-14 md:grid-cols-2 md:py-20">
      {PUBLICOS.map(({ icono: Icono, titulo, puntos, accion }) => (
        <article key={titulo} className="flex flex-col gap-5 rounded-2xl border bg-card p-6 md:p-8">
          <Icono className="size-8 text-primary" aria-hidden />
          <h2 className="text-xl font-bold tracking-tight">{titulo}</h2>
          <ul className="flex-1 space-y-3">
            {puntos.map((p) => (
              <li key={p} className="flex gap-2.5">
                <Check className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                {p}
              </li>
            ))}
          </ul>
          <Link href="/registro" className={buttonVariants({ variant: "outline", className: "h-11 px-5 sm:self-start" })}>
            {accion}
          </Link>
        </article>
      ))}
    </section>
  );
}

function Privacidad() {
  return (
    <section aria-labelledby="privacidad" className="mx-auto max-w-6xl px-4 pb-14 md:pb-20">
      <div className="flex flex-col gap-4 rounded-2xl bg-secondary p-6 text-secondary-foreground md:flex-row md:items-center md:p-8">
        <ShieldCheck className="size-10 shrink-0" aria-hidden />
        <div className="flex-1 space-y-1">
          <h2 id="privacidad" className="text-lg font-semibold">
            Tus datos, bajo tu control
          </h2>
          <p>
            Tú decides si las organizaciones pueden ver tu perfil, y puedes eliminar tu CV cuando quieras. Solo usamos tus
            datos para recomendarte ofertas.
          </p>
        </div>
        <Link href="/privacidad" className="py-2 font-medium underline underline-offset-4">
          Política de privacidad
        </Link>
      </div>
    </section>
  );
}

function Cierre() {
  return (
    <section className="bg-primary text-primary-foreground">
      <div className="mx-auto flex max-w-6xl flex-col items-start gap-6 px-4 py-14 md:flex-row md:items-center md:justify-between">
        <div className="space-y-2">
          <h2 className="text-2xl font-bold tracking-tight md:text-3xl">Tu próxima práctica puede estar aquí</h2>
          <p className="text-primary-foreground/85">Mira las ofertas vigentes; no necesitas cuenta para buscar.</p>
        </div>
        <Link
          href="/ofertas"
          className={buttonVariants({ variant: "outline", className: `${BOTON_GRANDE} border-transparent text-primary` })}
        >
          Explorar ofertas
        </Link>
      </div>
    </section>
  );
}

function Pie() {
  return (
    <footer className="border-t bg-card">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-muted-foreground md:flex-row md:items-center md:justify-between">
        <Logo />
        <nav aria-label="Pie de página" className="flex flex-wrap gap-x-6 gap-y-2">
          <Link href="/ofertas" className="py-2 hover:text-foreground">
            Ofertas
          </Link>
          <Link href="/privacidad" className="py-2 hover:text-foreground">
            Privacidad
          </Link>
        </nav>
        <p>© 2026 EncajaMatch</p>
      </div>
    </footer>
  );
}
