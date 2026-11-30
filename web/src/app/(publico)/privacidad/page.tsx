import type { Metadata } from "next";
import type { ReactNode } from "react";

export const metadata: Metadata = { title: "Política de privacidad" };

// Texto E de docs/consentimientos.md, tal cual. Si cambia, se cambia allí primero.
const CORREO = "giancarlo1234522@gmail.com";

const COLUMNAS = ["Datos", "Para qué los usamos", "Por qué podemos usarlos"];

const DATOS = [
  ["Nombre y correo", "Crear y gestionar tu cuenta", "Son necesarios para darte el servicio"],
  [
    "Perfil de estudiante: carrera, ciclo, habilidades, disponibilidad, modalidad y ubicación",
    "Recomendarte ofertas compatibles",
    "Son necesarios para darte el servicio",
  ],
  ["Tu CV y el texto que se extrae de él", "Ver la sección 3", "Tu consentimiento (casilla del CV)"],
  ["Tu perfil visible como candidato sugerido", "Ver la sección 4", "Tu consentimiento (casilla de visibilidad)"],
  [
    "Datos de la organización: nombre, tipo, RUC y descripción",
    "Verificar a la organización y publicar sus ofertas",
    "Son necesarios para darte el servicio",
  ],
];

function Seccion({ id, titulo, children }: { id?: string; titulo: string; children: ReactNode }) {
  return (
    <section id={id} className="space-y-3">
      <h2 className="text-lg font-semibold">{titulo}</h2>
      {children}
    </section>
  );
}

function Correo() {
  return (
    <a href={`mailto:${CORREO}`} className="font-medium break-all text-primary underline underline-offset-4">
      {CORREO}
    </a>
  );
}

export default function Pagina() {
  return (
    <article className="mx-auto max-w-3xl space-y-8 text-base leading-relaxed [&_ul]:list-disc [&_ul]:space-y-1 [&_ul]:pl-5">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold tracking-tight md:text-3xl">Política de privacidad de EncajaMatch</h1>
        <p className="text-muted-foreground italic">Vigente desde el 3 de diciembre de 2026</p>
      </header>

      <Seccion titulo="1. Quién es responsable de tus datos">
        <p>
          EncajaMatch es un proyecto académico del Grupo 11 del curso de Desarrollo de Software con IA. Para cualquier
          consulta sobre tus datos, escríbenos a <Correo />.
        </p>
      </Seccion>

      <Seccion titulo="2. Qué datos usamos y para qué">
        {/* En móvil cada fila se apila y cada dato muestra su título; desde md es una tabla normal. */}
        <div className="rounded-xl border">
          <table className="w-full text-left text-sm">
            <thead className="bg-muted max-md:sr-only">
              <tr>
                {COLUMNAS.map((titulo) => (
                  <th key={titulo} className="p-3 font-semibold">
                    {titulo}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {DATOS.map((fila) => (
                <tr key={fila[0]} className="border-t align-top max-md:block max-md:py-2 max-md:first:border-t-0">
                  {fila.map((celda, i) => (
                    <td
                      key={COLUMNAS[i]}
                      data-titulo={COLUMNAS[i]}
                      className="p-3 max-md:block max-md:py-1 max-md:before:block max-md:before:text-xs max-md:before:font-semibold max-md:before:text-muted-foreground max-md:before:content-[attr(data-titulo)]"
                    >
                      {celda}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p>
          El matching <strong>no usa</strong> tu edad, tu género ni tu foto.
        </p>
      </Seccion>

      <Seccion id="cv" titulo="3. Tu CV">
        <ul>
          <li>Guardamos el archivo en un almacenamiento privado al que solo tú tienes acceso.</li>
          <li>
            Extraemos su texto y lo convertimos en una representación numérica para compararlo con las ofertas. Este
            análisis se hace con inteligencia artificial.
          </li>
          <li>
            La IA solo recomienda. Ninguna decisión sobre ti se toma de forma automática: quien decide es la
            organización.
          </li>
          <li>Solo pueden ver tu CV las organizaciones a cuyas ofertas postules, y lo ven con un enlace temporal.</li>
          <li>Si eliminas tu CV, borramos el archivo, el texto extraído y su representación numérica.</li>
        </ul>
      </Seccion>

      <Seccion id="visibilidad" titulo="4. Aparecer como candidato sugerido">
        <ul>
          <li>
            Si activas esta opción, las organizaciones verificadas pueden ver tu nombre, carrera, ciclo y habilidades,
            además del puntaje y la explicación de por qué encajas con su oferta.
          </li>
          <li>No ven tu CV ni tu correo, salvo que postules a su oferta.</li>
          <li>Es opcional, no cambia tus recomendaciones y puedes desactivarla cuando quieras desde tu perfil.</li>
        </ul>
      </Seccion>

      <Seccion titulo="5. Con quién compartimos tus datos">
        <ul>
          <li>Con las organizaciones, solo en los casos de las secciones 3 y 4.</li>
          <li>
            Con los proveedores tecnológicos que procesan los datos por encargo nuestro: Supabase (base de datos y
            archivos), Vercel (alojamiento de la web) y OpenAI (análisis del texto con IA). Estos proveedores pueden
            estar fuera del Perú, así que tus datos pueden transferirse a otros países.
          </li>
          <li>No vendemos ni cedemos tus datos a nadie más.</li>
        </ul>
      </Seccion>

      <Seccion titulo="6. Cuánto tiempo guardamos tus datos">
        <p>
          Mientras tengas tu cuenta. Si eliminas tu CV o nos pides eliminar tu cuenta, borramos tus datos. Como es un
          proyecto académico, al terminar el curso eliminaremos todos los datos de la plataforma.
        </p>
      </Seccion>

      <Seccion titulo="7. Tus derechos">
        <p>
          Puedes acceder a tus datos, rectificarlos, pedir que los eliminemos u oponerte a su uso (derechos ARCO).
          También puedes retirar tu consentimiento en cualquier momento: desmarcando la casilla de visibilidad,
          eliminando tu CV o escribiéndonos a <Correo />. Si no estás conforme con nuestra respuesta, puedes presentar
          un reclamo ante la Autoridad Nacional de Protección de Datos Personales del Ministerio de Justicia y Derechos
          Humanos.
        </p>
      </Seccion>

      <Seccion titulo="8. Qué pasa si no das tu consentimiento">
        <p>Puedes usar EncajaMatch igual:</p>
        <ul>
          <li>Sin CV, tus recomendaciones se basan solo en tu perfil y no podrás postular.</li>
          <li>Sin activar la visibilidad, no aparecerás como candidato sugerido, pero sí podrás postular.</li>
        </ul>
      </Seccion>

      <Seccion titulo="9. Seguridad y cookies">
        <p>
          Cada usuario solo accede a sus propios datos, los CV se guardan en un almacenamiento privado y todas las
          conexiones están cifradas (HTTPS). Usamos solo las cookies necesarias para mantener tu sesión iniciada.
        </p>
      </Seccion>

      <Seccion titulo="10. Edad mínima">
        <p>EncajaMatch está dirigido a personas de 18 años o más.</p>
      </Seccion>
    </article>
  );
}
