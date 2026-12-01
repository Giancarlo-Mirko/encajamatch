# EncajaMatch · Arquitectura

Este documento es la fuente de verdad técnica. Si el código y este documento no coinciden, se corrige uno de los dos en el mismo PR.

---

## 1. Vista general

```mermaid
flowchart LR
  U["Usuario<br/>(PWA en móvil o escritorio)"]
  subgraph Vercel["Vercel · un proyecto, un dominio"]
    W["web/<br/>Next.js"]
    A["api/<br/>Flask"]
  end
  S[("Supabase<br/>Postgres + Auth + Storage + pgvector")]
  O["OpenAI API<br/>embeddings + LLM"]

  U --> W
  W -- "CRUD con RLS<br/>(supabase-js + JWT del usuario)" --> S
  W -- "/api/* + JWT del usuario" --> A
  A -- "service role" --> S
  A --> O
```

## 2. Responsabilidades

| Componente | Hace | No hace |
|------------|------|---------|
| **web/** (Next.js) | Interfaz, PWA, login (Supabase Auth) y CRUD de perfiles, ofertas y postulaciones **directo contra Supabase**. La seguridad la aplica la RLS | No contiene lógica de IA ni usa la service role key |
| **api/** (Flask) | Solo la IA: extraer el texto del CV, generar embeddings, filtrar y puntuar el match, y redactar la explicación | No hace CRUD de pantallas |
| **Supabase** | Fuente única de datos. Auth, Storage (CV), pgvector y RLS. Migraciones con Supabase CLI | — |
| **Vercel** | Despliega web y api juntos. Preview por PR y producción desde `main` | — |

## 3. Decisiones

| # | Decisión | Alternativa descartada | Por qué |
|---|----------|------------------------|---------|
| D1 | Next hace el CRUD directo contra Supabase con RLS. Flask solo hace la IA | Todo el backend en Flask | Menos código. La seguridad vive en la base de datos, no repetida en cada endpoint |
| D2 | Web y API en **un solo proyecto de Vercel con [Services](https://vercel.com/docs/services)** (beta), con el mismo dominio | Dos proyectos de Vercel | Un preview por PR con front y back juntos, sin CORS ni bypass de protección. Si Services falla en EM-7 → **plan B** (§10) |
| D3 | El navegador llama a Flask con el JWT de Supabase y Flask lo valida con `supabase.auth.get_user(jwt)` | Clave compartida Next → Flask | Flask sabe qué usuario llama y puede validar que la oferta sea suya |
| D4 | OpenAI para los embeddings (`text-embedding-3-small`, 1536 dimensiones) **y** para la explicación | Gemini o un modelo local | Un proveedor, una clave y un SDK. Es multilingüe y el costo es de centavos |
| D5 | Postgres (pgvector) calcula la **similitud**. Python aplica los **filtros duros y el puntaje** | Todo en SQL | Las reglas, escritas como funciones puras, se prueban con pytest sin base de datos |
| D6 | El horario es una columna `bloques text[]` con valores como `'lun-manana'` | Tablas `student_availability` y `offer_schedule` | Dos tablas menos. El cruce de horarios es una intersección de conjuntos |
| D7 | Catálogos para `carreras` y `habilidades` | Texto libre | Con texto libre, "Python" ≠ "python 3" y el criterio de "obligatorias cubiertas" deja de funcionar |
| D8 | Los puntajes se calculan **en cada consulta**. Solo se guarda en caché la **explicación** del LLM | Tabla de puntajes en caché | Calcular cientos de puntajes en Python toma milisegundos, y así nunca quedan desactualizados. Solo el LLM cuesta dinero |
| D9 | Sin índice vectorial | HNSW | Con cientos de filas, el escaneo exacto es instantáneo. `ponytail:` agregar HNSW si hay más de 10 000 ofertas |
| D10 | Tablas, columnas y dominio en **español, sin tildes ni ñ** | Inglés o mezcla | El dominio y el equipo son hispanohablantes. Se evita traducir dos veces |
| D11 | Una sola instancia remota de Supabase (desarrollo + demo) | Un proyecto separado para producción | Plan gratuito y sin usuarios reales. Se separa cuando los haya |
| D12 | Repo **privado** en la cuenta **personal** de GitHub del LT | Repo en una organización de GitHub | Vercel Hobby no despliega repos privados de organizaciones. La protección de ramas en un repo privado requiere GitHub Pro (gratis con el Student Developer Pack) |
| D13 | Pruebas E2E con Playwright contra la web local, con Flask simulado | Verificar a mano | Cada criterio de la web queda como un test repetible en móvil y escritorio, y el CI detecta regresiones |
| D14 | Ubicación como código **UBIGEO** del INEI, con un catálogo de todos los distritos del Perú | Texto libre, o una lista solo de Lima | El alcance es todo el Perú. Con el código (`DDPPdd`), la misma provincia o el mismo departamento se comparan por prefijo, sin consultar otras tablas |

## 4. Estructura de carpetas

```
encajamatch/
├── README.md
├── AGENTS.md                    # reglas para agentes de IA (las lee cualquier CLI)
├── CLAUDE.md                    # importa AGENTS.md
├── vercel.json                  # services: web + api (EM-7)
├── .github/
│   ├── pull_request_template.md
│   └── workflows/ci.yml         # lint + typecheck + pytest + Playwright (EM-1, EM-6)
├── docs/
│   ├── vision.md                # objetivo, alcance, resultado esperado
│   ├── arquitectura.md          # este archivo
│   ├── flujo-de-trabajo.md      # Git Flow, tickets, PR, DoD
│   ├── backlog.md               # épicas y tickets con criterios
│   ├── consentimientos.md       # textos legales que usa la web
│   ├── diseno.md                # guía visual: colores, fuente y logo
│   ├── marca/                   # isotipo.svg e icono-app.svg
│   └── api/openapi.yaml         # contrato de Flask (EM-3)
├── supabase/                    # creado por `supabase init` (EM-2)
│   ├── config.jsonc             # configuración local (Supabase CLI 3.x)
│   ├── migrations/              # una migración por ticket
│   ├── tests/                   # tests de pgTAP (supabase test db)
│   └── seed.sql                 # datos ficticios (EM-2, EM-8)
├── web/                         # Next.js + TypeScript (EM-4)
│   ├── src/app/
│   │   ├── (publico)/           # /, /ofertas, /ofertas/[id]
│   │   ├── (auth)/              # /login, /registro
│   │   ├── estudiante/          # perfil, cv, recomendaciones, postulaciones
│   │   ├── organizacion/        # perfil, ofertas, ofertas/[id]/candidatos, ofertas/[id]/postulaciones
│   │   ├── admin/               # organizaciones pendientes, moderación de ofertas
│   │   ├── patrones/            # catálogo de componentes (solo en desarrollo)
│   │   ├── offline/             # página "Sin conexión" (PWA)
│   │   └── manifest.ts          # manifest de la PWA
│   ├── src/components/          # ui/ (shadcn) + componentes compartidos
│   ├── src/lib/
│   │   ├── supabase/            # clientes de navegador y de servidor (@supabase/ssr)
│   │   ├── api.ts               # ÚNICO punto de llamada a Flask (+ modo mock)
│   │   └── mocks.ts             # ejemplos del contrato (desarrollo y tests)
│   ├── src/types/supabase.ts    # generado, no se edita a mano
│   ├── public/                  # íconos de la PWA y sw.js
│   ├── e2e/                     # pruebas de Playwright, un archivo por ticket (EM-6)
│   ├── playwright.config.ts     # proyectos movil (360 px) y escritorio (1280 px)
│   └── .env.example
└── api/                         # Flask + Python 3.12 (EM-5)
    ├── app.py                   # app Flask + rutas (Vercel detecta `app`)
    ├── auth.py                  # valida el JWT de Supabase y el rol
    ├── cv.py                    # PDF → texto (pypdf)
    ├── ia.py                    # embeddings + explicación (con modo fake)
    ├── matching.py              # filtros duros + puntaje: funciones puras
    ├── config.py                # pesos, modelos y calibración
    ├── prompts/explicacion.txt  # prompt versionado
    ├── requirements.txt
    ├── .env.example
    └── tests/
        ├── test_matching.py
        ├── fixtures/            # PDF de prueba
        └── evaluacion.json      # set de evaluación (EM-8)
```

**Regla:** no se crean rutas en `web/src/app/api/`, porque el prefijo `/api` le pertenece a Flask.

## 5. Modelo de datos

Todas las tablas viven en el esquema `public`, con RLS activada.

```
perfiles         id (= auth.users.id) · rol (estudiante | organizacion | admin) · nombre · creado_en   -- nombre = "nombre apellidos"
carreras         slug (pk) · nombre                              -- catálogo
habilidades      slug (pk) · nombre                              -- catálogo
ubigeos          codigo char(6) (pk, INEI: DDPPdd) · departamento · provincia · distrito · busqueda   -- catálogo de todo el Perú; busqueda va en minúsculas y sin tildes

estudiantes      id (pk, fk perfiles)
                 carrera (fk carreras) · ciclo (1–12)
                 habilidades text[]            -- slugs del catálogo
                 tipos_buscados tipo_oferta[] · modalidades modalidad[]
                 ubigeo (fk ubigeos) · bloques text[] · horas_disponibles
                 presentacion text
                 cv_path · cv_texto · consentimiento_cv_en timestamptz
                 visible_para_organizaciones bool default false
                 embedding vector(1536) · embedding_modelo · embedding_estado (pendiente | listo | error)

organizaciones   id (pk, fk perfiles) · nombre · tipo (empresa | ong) · ruc · descripcion
                 verificada bool default false · compromiso_datos_en timestamptz

ofertas          id · organizacion_id (fk organizaciones)
                 tipo tipo_oferta (practica_preprofesional | practica_profesional | voluntariado)
                 titulo · actividades text · responsabilidades text
                 carreras text[] (vacío = cualquiera) · ciclo_min
                 habilidades_obligatorias text[] · habilidades_deseables text[]
                 bloques text[] · horas_semana · fecha_inicio · duracion_meses
                 modalidad (presencial | remoto | hibrido) · ubigeo (fk ubigeos) · direccion · dias_presenciales
                 vacantes · fecha_limite · subvencion (null en voluntariado) · beneficios
                 estado (borrador | publicada | cerrada | despublicada)
                 embedding vector(1536) · embedding_modelo · embedding_estado
                 creado_en · actualizado_en

postulaciones    id · estudiante_id · oferta_id · estado (enviada | en_revision | aceptada | rechazada)
                 creado_en · unique (estudiante_id, oferta_id)

explicaciones    estudiante_id · oferta_id · texto · creado_en · pk (estudiante_id, oferta_id)
```

**Bloques horarios:** `{lun|mar|mie|jue|vie|sab|dom}-{manana|tarde|noche}`, 21 valores posibles.

**Restricciones en la base de datos (no en el código):**

- `bloques` solo admite los 21 valores válidos (`check`).
- Si `modalidad <> 'remoto'`, `ubigeo` es obligatorio (`check`).
- `ciclo between 1 and 12`.

**Catálogos:** `carreras`, `habilidades` y `ubigeos` (todos los distritos del Perú, unos 1 890, con los códigos del INEI) se cargan en una **migración**, no en el seed. Así existen también en el Supabase remoto, porque `supabase db push --remote` no ejecuta el seed.

**Storage:** bucket `cvs` **privado**, con la ruta `{user_id}/cv.pdf`. Solo admite `application/pdf` de hasta 2 MB (límite configurado en el bucket).

## 6. Seguridad

### 6.1 RLS por tabla

| Tabla | Quién lee | Quién escribe |
|-------|-----------|---------------|
| `perfiles` | El propio usuario; el admin lee todos | El propio usuario, **excepto `rol`** |
| `estudiantes` | El propio estudiante; una organización, solo si ese estudiante postuló a una de sus ofertas; el admin | El propio estudiante |
| `organizaciones` | Todos (es información pública) | La propia organización, **excepto `verificada`**. Solo el admin cambia `verificada` |
| `ofertas` | `publicada`: todos. Las demás: su organización y el admin | Su organización, y solo si está `verificada`. El admin puede pasarla a `despublicada` |
| `postulaciones` | El estudiante que postuló y la organización dueña de la oferta | El estudiante crea la postulación (solo en ofertas publicadas). La organización cambia el `estado` |
| `explicaciones` | Nadie desde el navegador (solo Flask) | Solo Flask |
| `carreras`, `habilidades` | Todos | Solo por migración |
| Storage `cvs` | El dueño; una organización, si el estudiante postuló a una de sus ofertas | El dueño, y solo en su carpeta |

- Las columnas protegidas (`rol`, `verificada`) se blindan con permisos por columna: `revoke update` + `grant update (col1, col2…)`.
- La función `es_admin()` (`security definer`) lee el rol para las políticas.
- Las acciones del admin van por funciones RPC: `admin_verificar_organizacion(id)` y `admin_despublicar_oferta(id)`. Como el admin también usa el rol `authenticated`, los permisos por columna lo bloquearían a él mismo.
- Una oferta en `borrador` puede estar incompleta. Una `publicada` tiene que estar completa: lo exige un `check` de la base de datos.
- El trigger `on auth.users insert` crea la fila en `perfiles` con el rol que viene en `raw_user_meta_data`. Si el rol es `admin`, **el registro falla**.

### 6.2 Llamadas a Flask

1. `web/src/lib/api.ts` envía `Authorization: Bearer <access_token de Supabase>`.
2. Flask valida el token con `supabase.auth.get_user(token)`, lee el rol en `perfiles` y aplica la regla de cada endpoint (§7).
3. Flask lee y escribe con la **service role key**, así que **cada endpoint comprueba la propiedad** (por ejemplo, que la oferta sea de la organización que llama).

### 6.3 Secretos

- La service role key y la clave de OpenAI **solo existen en Flask**. Ninguna variable `NEXT_PUBLIC_*` contiene secretos.
- Los archivos `.env*` están en `.gitignore`. Solo se suben los `.env.example`, con los nombres de las variables y valores de ejemplo.
- **Los desarrolladores no usan secretos de producción.** En local trabajan con Supabase local (las claves que muestra `supabase status` son de demostración y no sirven fuera de su PC) y con `IA_MODO=fake`, que no necesita clave de OpenAI.
- Los secretos reales viven **solo en Vercel**, y solo el LT tiene acceso: en el plan Hobby, el proyecto de Vercel no admite más miembros.
- Si hace falta probar con OpenAI real (EM-19), el LT crea una clave de desarrollo con un límite de gasto bajo y la entrega por un enlace de un solo uso. Nunca por el chat ni por el repo.
- El CI no usa ningún secreto: corre con Supabase local y con `IA_MODO=fake`.
- Si una clave se sube por error, se revoca y se regenera de inmediato. Borrarla del historial de git no basta.

## 7. API de Flask (resumen del contrato)

El contrato completo vive en `docs/api/openapi.yaml` (EM-3). Cambiarlo requiere un PR propio aprobado por el LT.

| Método y ruta | Quién | Qué hace | Ticket |
|---------------|-------|----------|--------|
| `GET /api/health` | Público | `{"ok": true}` | EM-5 |
| `POST /api/cv/procesar` | Estudiante | Descarga su CV de Storage, extrae el texto, guarda `cv_texto` y regenera su embedding | EM-16 |
| `POST /api/embeddings/estudiante` | Estudiante | Regenera su embedding y borra sus explicaciones en caché | EM-17 |
| `POST /api/embeddings/ofertas/{id}` | La organización dueña | Ídem para la oferta | EM-17 |
| `GET /api/match/estudiante?limite=20` | Estudiante | Ofertas recomendadas | EM-18, EM-19 |
| `GET /api/match/ofertas/{id}?limite=20` | La organización dueña | Candidatos sugeridos | EM-18, EM-19 |

**Errores:** `401` (falta el token o no es válido) · `403` (rol incorrecto o el recurso no es suyo) · `404` · `422` (por ejemplo, un CV sin texto extraíble). El cuerpo siempre es `{"error": "mensaje para el usuario"}`.

**Ejemplo: `GET /api/match/estudiante`**

```json
{
  "resultados": [
    {
      "oferta_id": "6f1c…",
      "titulo": "Practicante de análisis de datos",
      "organizacion": "ONG Ejemplo",
      "puntaje": 82,
      "desglose": { "similitud": 0.74, "obligatorias": 1.0, "horario": 0.67, "cercania": 1.0 },
      "faltantes": ["power-bi"],
      "explicacion": "Coincides en 4 de 5 habilidades (Python, SQL…). Tu disponibilidad de tardes cubre el horario. Te falta Power BI."
    }
  ]
}
```

`explicacion` es `null` fuera del top 5. `GET /api/match/ofertas/{id}` devuelve `estudiante_id`, `nombre`, `carrera`, `ciclo`, `habilidades`, `puntaje`, `desglose`, `explicacion` y `postulo` (bool). **No** devuelve el CV ni datos de contacto.

## 8. Matching

```mermaid
sequenceDiagram
  participant W as web
  participant A as api (Flask)
  participant S as Supabase
  participant O as OpenAI
  W->>A: GET /api/match/estudiante (JWT)
  A->>S: valida el JWT y lee el estudiante (service role)
  A->>S: rpc similitud_ofertas(estudiante_id)
  S-->>A: ofertas publicadas y vigentes + similitud de coseno
  A->>A: pasa_filtros() → puntuar() → ordenar
  A->>S: explicaciones en caché del top 5
  A->>O: solo las que faltan
  A->>S: guarda las explicaciones nuevas
  A-->>W: resultados
```

### 8.1 Qué texto se vectoriza

- **Estudiante:** carrera + habilidades + presentación + `cv_texto` (truncado a unos 20 000 caracteres).
- **Oferta:** título + actividades + responsabilidades + carreras + habilidades obligatorias y deseables.
- **Nunca** se incluyen el nombre, la edad, el género ni la foto.

### 8.2 Capa 1: filtros duros (`matching.pasa_filtros`)

La oferta se descarta si no cumple **todo** lo siguiente:

- `oferta.tipo` ∈ `estudiante.tipos_buscados`
- `oferta.modalidad` ∈ `estudiante.modalidades`
- `oferta.bloques ∩ estudiante.bloques ≠ ∅` y `oferta.horas_semana ≤ estudiante.horas_disponibles`
- `estudiante.ciclo ≥ oferta.ciclo_min`
- `oferta.carreras` está vacío o contiene `estudiante.carrera`
- Si la oferta no es remota: está en el mismo departamento que el estudiante (`oferta.ubigeo[:2] == estudiante.ubigeo[:2]`)

### 8.3 Capa 2: puntaje (`matching.puntuar`), de 0 a 100

```
puntaje = 100 × ( 0.50 × similitud_normalizada
                + 0.20 × obligatorias_cubiertas   # |obligatorias ∩ habilidades| / |obligatorias|  (1 si no hay)
                + 0.15 × solape_horario           # |bloques_oferta ∩ bloques_estudiante| / |bloques_oferta|
                + 0.15 × cercania )               # remota o mismo distrito = 1 · misma provincia = 0.7 · mismo departamento = 0.4
```

- Los **pesos** se definen en `api/config.py`, en un único lugar. Un test verifica que suman 1.
- **Cercanía con UBIGEO:** el código `DDPPdd` ya trae el departamento (los 2 primeros dígitos) y la provincia (los 4 primeros), así que se compara por prefijo. Una oferta presencial o híbrida de otro departamento ya quedó descartada en la capa 1.
- **Calibración:** la similitud de coseno de `text-embedding-3-small` casi nunca sale de un rango estrecho (aproximadamente entre 0.2 y 0.7). Si se usara tal cual, todas las ofertas sacarían puntajes parecidos. Por eso se normaliza con `clamp((sim - SIM_MIN) / (SIM_MAX - SIM_MIN), 0, 1)`. `SIM_MIN` y `SIM_MAX` están en `config.py` y **se ajustan con el set de evaluación** (EM-8).
- El desglose se devuelve siempre. Es lo que hace que el matching no sea una caja negra.

### 8.4 Capa 3: explicación (`ia.explicar`)

- Solo se genera para el **top 5**. El LLM recibe solo datos estructurados (habilidades coincidentes, faltantes, horario y modalidad), para que no invente nada.
- Se guarda en `explicaciones`. Si se regenera el embedding de ese estudiante o de esa oferta, se borra.
- Si el LLM falla o tarda más de 10 s, el resultado se devuelve con `explicacion: null` y **nunca** con un error 500.

### 8.5 Cuándo se regeneran los embeddings

- Cada vez que se guarda el perfil o una oferta, la web llama a `POST /api/embeddings/...`. Si esa llamada falla, **no se pierde lo guardado**: queda `embedding_estado = 'error'` y se muestra un aviso.
- Para el seed o para un cambio de modelo: `flask --app app regenerar-embeddings`.
- Cada vector guarda `embedding_modelo`, porque los vectores de modelos distintos no se pueden comparar.

### 8.6 Modo fake

Con `IA_MODO=fake`, `ia.py` devuelve embeddings deterministas (derivados de un hash del texto) y una explicación fija. Así se puede desarrollar y correr los tests **sin clave de OpenAI y sin costo**.

## 9. PWA y responsive

**PWA** (según la [guía oficial de Next.js](https://nextjs.org/docs/app/guides/progressive-web-apps), sin librerías):

- `web/src/app/manifest.ts`: nombre, `display: "standalone"`, `theme_color` e íconos de 192 y 512 px, más una versión *maskable* en `public/icons/`.
- `web/public/sw.js`: un service worker escrito a mano. Precachea `/offline`, usa *network-first* para la navegación y, sin red, muestra `/offline`.
- **Nunca se cachea** `/api/*` ni nada de Supabase, porque son datos personales.
- El service worker se registra desde un componente cliente en el layout.
- Para probarlo en local: `next dev --experimental-https`, y revisar Chrome DevTools → Application.
- Fuera de alcance: modo offline real con datos (si algún día hace falta, usar Serwist).

**Responsive:**

- Tailwind mobile-first. Se prueba a 360, 768 y 1280 px.
- En móvil la navegación es una barra inferior. En pantallas `md` o más anchas, una barra lateral o superior.
- Las tablas pasan a ser tarjetas por debajo de `md`.
- El formulario de oferta, que es largo, se divide en secciones con encabezados.
- La ubicación se elige con un único buscador de "Distrito, provincia, departamento" (el componente `SelectorUbicacion`, un combobox de shadcn), no con tres listas desplegables.

## 10. Entornos, variables y despliegue

### 10.1 Variables

| Variable | Dónde | Uso |
|----------|-------|-----|
| `NEXT_PUBLIC_SUPABASE_URL` | web | URL del proyecto Supabase |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | web | Clave pública (anon o publishable) |
| `NEXT_PUBLIC_USE_MOCKS` | web | `true` → `api.ts` devuelve los mocks del contrato |
| `NEXT_PUBLIC_API_URL` | web | Vacía con Services (mismo dominio). En el plan B, la URL de la api |
| `SUPABASE_URL` | api | — |
| `SUPABASE_SERVICE_ROLE_KEY` | api | **Secreta** |
| `OPENAI_API_KEY` | api | **Secreta**. Va con un límite de gasto en el panel de OpenAI |
| `EMBEDDING_MODEL` | api | `text-embedding-3-small` |
| `LLM_MODEL` | api | Un modelo pequeño y barato de OpenAI |
| `IA_MODO` | api | `real` o `fake` |

### 10.2 Desarrollo local

```bash
# 1) Base de datos local (requiere Docker Desktop)
supabase start
supabase db reset                 # aplica las migraciones y carga el seed

# 2) API (terminal 1)
cd api
python -m venv .venv
.venv\Scripts\activate            # Windows  (macOS/Linux: source .venv/bin/activate)
pip install -r requirements.txt
flask --app app run --port 5328

# 3) Web (terminal 2)
cd web
npm install
npm run dev                       # http://localhost:3000
```

En desarrollo, `next.config.ts` redirige `/api/:path*` a `http://127.0.0.1:5328/api/:path*` (solo cuando `NODE_ENV === 'development'`). Así no hace falta CORS en local.

Si alguien no puede usar Docker, puede trabajar contra el Supabase remoto **sin aplicar migraciones** (eso lo hace solo el LT).

### 10.3 Despliegue

**En uso: plan A (Services)**, verificado en EM-7. Proyecto de Vercel `encajamatch` (Hobby, cuenta personal del LT):

- **Producción:** https://encajamatch.vercel.app, que se despliega desde `main`.
- **Previews:** uno por PR y por rama, por ejemplo `develop`. Están sin Vercel Authentication para que todo el equipo pueda abrirlos. **Límite de Hobby:** Vercel solo despliega commits cuyo autor es el LT. Los PR del equipo no tienen preview, y el deploy de `develop` se actualiza con el siguiente merge del LT. Decisión del LT: se mantiene así, y en los PR de front las capturas reemplazan al preview.
- **Variables:** en Production y Preview. `SUPABASE_SERVICE_ROLE_KEY` es de tipo *sensitive* y no se puede volver a leer. `NEXT_PUBLIC_USE_MOCKS=true` e `IA_MODO=fake` hasta EM-16, EM-17 y la clave de OpenAI.

El archivo `vercel.json` en la raíz:

```json
{
  "services": {
    "web": { "root": "web/" },
    "api": { "root": "api/", "entrypoint": "app:app" }
  },
  "rewrites": [
    { "source": "/api/(.*)", "destination": { "service": "api" } },
    { "source": "/(.*)", "destination": { "service": "web" } }
  ]
}
```

- Vercel le pasa a Flask la ruta completa (`/api/health` llega como `/api/health`), por eso las rutas de Flask van en un Blueprint con `url_prefix="/api"`.
- Límites de Vercel Hobby para Python: 300 s por invocación y 500 MB de bundle. Procesar un CV tarda unos segundos, así que todo es síncrono.

**Plan B: dos proyectos de Vercel** (solo si Services falla en EM-7):

- Uno con *Root Directory* `web/` y otro con *Root Directory* `api/`.
- `NEXT_PUBLIC_API_URL` apunta a la api.
- Flask necesita CORS, restringido a los dominios de la web.
- En el proyecto de la api hay que desactivar *Deployment Protection* (ya está protegida por el JWT), o el navegador no podrá llamar a sus previews.

**Proyecto remoto:** `encajamatch` (ref `irfwsefatmrhcwdujtye`, región São Paulo), en la organización EncajaMatch del LT. Confirmación por correo desactivada.

**Migraciones remotas:** solo el LT las aplica, después de hacer merge a `develop`: `npx supabase db push --remote`. En la CLI 3.x, sin `--remote` el comando apunta a la base local. Con `--dry-run` muestra qué aplicaría sin cambiar nada.

**Repositorio y Vercel Hobby:** el repo es privado y debe estar en la cuenta **personal** de GitHub del LT. Vercel Hobby no despliega repos privados de organizaciones de GitHub, y en las cuentas personales sí despliega los commits de los colaboradores. Si aun así Vercel bloquea algún despliegue, la salida es la prueba gratuita de Vercel Pro (14 días, justo lo que dura el proyecto).

## 11. Pruebas

| Capa | Herramienta | Qué se prueba | Dónde |
|------|-------------|---------------|-------|
| Lógica de IA | pytest (`IA_MODO=fake`) | Filtros, puntaje, textos de los embeddings y autorización de los endpoints | `api/tests/` |
| Web de punta a punta | Playwright (Chromium) | Cada criterio de aceptación que se ve en pantalla, en `movil` (360 × 740, táctil) y en `escritorio` (1280 × 800) | `web/e2e/` |
| Base de datos | `supabase start` + `supabase test db` (pgTAP) en el CI | Que las migraciones y el seed se apliquen desde cero, y que la RLS y las restricciones bloqueen lo que deben | `supabase/tests/` |

**Cómo corre Playwright:**

- `playwright.config.ts` levanta `npm run dev`, y cada test intercepta `/api/**` con `simularApi(page)` usando los ejemplos del contrato. Así los tests no dependen de Flask ni de OpenAI, y pueden simular errores (500, 422).
- Los datos vienen de Supabase local con el seed (`supabase db reset`). Los usuarios de prueba tienen contraseñas conocidas (EM-2).
- `web/e2e/utils.ts` tiene los ayudantes compartidos: `iniciarSesion(page, rol)`, `sinScrollHorizontal(page)` y `simularApi(page, respuestas?)`.
- En el CI: Supabase CLI → `supabase start` → `supabase db reset` → `npx playwright install --with-deps chromium` → `npx playwright test`. Si algo falla, el reporte HTML queda como artefacto.
- La integración real web ↔ Flask ↔ OpenAI se prueba a mano en el preview de cada PR.
