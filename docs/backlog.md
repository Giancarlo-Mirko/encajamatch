# EncajaMatch · Backlog

Fuente de verdad de los tickets. En Jira se copia cada ticket tal cual, con su clave `EM-<n>`. Si cambia el alcance, se cambia **aquí** en un PR (`docs(EM-n): …`).

Referencias: [vision.md](vision.md) · [arquitectura.md](arquitectura.md) · [flujo-de-trabajo.md](flujo-de-trabajo.md)

---

## Cómo leer este backlog

- **Área:** `plataforma` (repo, CI y despliegue) · `bd` (Supabase) · `web` (Next.js) · `api` (Flask). En Jira va como etiqueta y sirve para asignar.
- **Prioridad:** **Debe** (sin esto no hay demo) · **Debería** (si falta tiempo, tiene una alternativa).
- **Responsable:** se asigna en la planificación de cada sprint, no por adelantado.
- **Dependencias:** cada ticket depende solo de tickets ya terminados o del que va justo antes en su cadena. **Ningún criterio espera a un ticket posterior**, así que un ticket se cierra apenas cumple sus criterios. Hay dos cadenas que se hacen en orden: la de IA (**EM-17 → EM-16 → EM-18 → EM-19 → EM-32**, pensada para una sola persona) y **EM-14 → EM-22**. Todo lo demás es independiente.
- **Tests:** todo ticket de `web` trae sus tests de Playwright y todo ticket de `api` trae sus tests de pytest ([Definición de Hecho](flujo-de-trabajo.md#6-definición-de-listo-y-definición-de-hecho)). Por eso no se repite en cada ticket.
- **Objetivo y Cómo hacerlo:** cada ticket dice qué debe existir al terminar y trae pasos sugeridos. Si encuentras una forma más simple que cumple los criterios, úsala y explícalo en el PR.
- **Sin subtareas en Jira:** los pasos de "Cómo hacerlo" son la lista de control del ticket.

**Al crear los tickets en Jira:** crea primero las 25 tareas **en este orden** (EM-1 … EM-25) y **después** las épicas. Así las claves coinciden con este documento, porque en Jira las épicas también consumen una clave.

**Cambios de alcance:** cada ticket nuevo o cambio de alcance queda anotado en [cambios-de-alcance.md](cambios-de-alcance.md), con su motivo y su PR.

## Plan de sprints

| Sprint | Fechas | Objetivo del sprint | Tickets |
|--------|--------|---------------------|---------|
| **Sprint 1** | lun 30 nov – **jue 3 dic** | Fundación desplegada. Registro, perfiles, CV y ofertas funcionando. La API genera embeddings | EM-1 a EM-13, EM-16, EM-17 |
| **Sprint 2** | vie 4 dic – **jue 10 dic** | Matching con explicación, IA real, postulaciones, PWA y demo final | EM-14, EM-15, EM-18 a EM-25, EM-32 a EM-35 |
| **Sprint 3** | jue 10 dic – jue 17 dic | Correcciones y mejoras vistas al probar v1.0.0 en producción. Entran a `main` como hotfix, cada una con su tag | EM-36 a EM-39 |

### Día a día

| Día | Qué debe quedar en `develop` |
|-----|------------------------------|
| **Lun 30 nov** | EM-1 a mediodía (desbloquea a todos). Empiezan en paralelo EM-2, EM-3, EM-4 y EM-5 |
| **Mar 1 dic** | EM-2, EM-3, EM-4 y EM-5. **La Fundación no se negocia: tiene que estar hoy** |
| **Mié 2 dic** | EM-17 (empieza la cadena de IA). El equipo toma EM-8 y EM-9 a EM-13 |
| **Jue 3 dic** | EM-16, y lo que quede de EM-8 a EM-13 → `release/0.1` → `main`. Revisión y retro |
| **Vie 4 – lun 7 dic** | Planificación del Sprint 2. EM-18 → EM-19 (cadena de IA). EM-14, EM-15, EM-23 y EM-24 |
| **Mar 8 dic** | EM-32 (IA real y medición). EM-20, EM-21, EM-22 (después de EM-14), EM-25 y EM-35 |
| **Mié 9 dic** | **18:00, congelamiento** → `release/1.0`. Solo se aceptan correcciones. Se ensaya la demo con el resultado de EM-32 |
| **Jue 10 dic** | `release/1.0` → `main` (v1.0.0). **Demo** |

Lo que no llegue al cierre del Sprint 1 pasa al inicio del Sprint 2. Desde el miércoles 9 a las 18:00 no entra nada nuevo.

## Mapa de dependencias

```mermaid
flowchart LR
  F["Fundación: EM-1 a EM-7 ✓"] --> E8["EM-8 seed + set"] & WEB["Independientes: EM-9 … 13 · EM-15 · EM-20 · EM-21 · EM-23 … 25 · EM-35"] & E14["EM-14 detalle"] & E17["EM-17 embeddings"]
  E14 --> E22["EM-22 postular"]
  E17 --> E16["EM-16 CV"] --> E18["EM-18 puntaje"] --> E19["EM-19 explicación"] --> E32["EM-32 IA real y medición"]
  E8 --> E32
```

Una vez terminada la Fundación, **todo avanza en paralelo** salvo las dos cadenas, que se hacen en orden. Ningún ticket queda a la espera de uno posterior para cerrarse.

## Épicas

| Épica | Tickets |
|-------|---------|
| E0 · Fundación | EM-1 a EM-8 |
| E1 · Usuarios | EM-9 a EM-12, EM-33 y EM-34 |
| E2 · Ofertas | EM-13 a EM-15 y EM-35 |
| E3 · Matching | EM-16 a EM-21 y EM-32 |
| E4 · Postulaciones | EM-22, EM-23 |
| E5 · Plataforma | EM-24, EM-25 y EM-36 a EM-39 |

---

## E0 · Fundación

### EM-1 · Repositorio, ramas y CI
**Área:** plataforma · **Prioridad:** Debe · **Sprint:** 1 · **Depende de:** — · **Toca:** `.github/`, raíz

**Objetivo:** Al terminar, los 4 integrantes tienen acceso a un repo privado con la documentación, `main` y `develop` están protegidas y cada PR corre el CI.

**Historia:** Como equipo, queremos un repo con ramas protegidas y CI, para que todo cambio pase por un PR revisado.

**Incluye:** el repo **privado** en la cuenta **personal** de GitHub del LT (no en una organización, [arquitectura D12](arquitectura.md#3-decisiones)) con estos documentos, las ramas `main` y `develop`, la protección de ramas (con GitHub Pro del Student Pack), el workflow de CI (web: `npm run lint` + `npx tsc --noEmit`; api: `pytest`; cada uno solo si cambia su carpeta; el job de Playwright se agrega en EM-6), la app *GitHub for Jira* y la invitación a los 3 desarrolladores.
**No incluye:** despliegue (EM-7) ni esqueletos (EM-4, EM-5).

**Cómo hacerlo:**
1. Activa GitHub Pro con el [Student Developer Pack](https://education.github.com/pack) en tu cuenta personal. Sin Pro, un repo privado no tiene protección de ramas.
2. Con `gh auth status` comprueba que estás en tu cuenta personal. En la carpeta del proyecto: `git init -b main`, `git add .`, `git commit -m "docs(EM-1): documentación inicial"` y `gh repo create encajamatch --private --source . --push`.
3. Crea `develop` y súbela: `git switch -c develop` y `git push -u origin develop`. En *Settings → General*, ponla como rama por defecto, para que los PR apunten a `develop` sin pensarlo.
4. Escribe `.github/workflows/ci.yml` con los jobs `web` (Node LTS: `npm ci`, `npm run lint`, `npx tsc --noEmit`) y `api` (Python 3.12: `pip install -r requirements.txt`, `pytest`). **No uses `paths:` en el workflow**: si un check obligatorio no corre, el PR queda bloqueado para siempre. Haz que los jobs corran siempre y salta sus pasos con `if: hashFiles('web/package.json') != ''` mientras la carpeta no exista.
5. Cuando el CI haya corrido una vez (antes, sus checks no aparecen para elegirlos), protege `main` y `develop` en *Settings → Branches*: PR obligatorio, 1 aprobación, checks en verde y sin force push. **No** marques "Do not allow bypassing the above settings": así tú, como dueño del repo, puedes hacer merge de tus propios PR, porque GitHub no deja aprobar un PR propio. El resto del equipo, como colaboradores, no puede saltarse la protección.
6. Instala la app *GitHub for Jira* (gratis, desde el Marketplace de Atlassian) en encajamatch.atlassian.net y conéctala al repo.
7. Invita a Emir, Lehidy y Giancarlo Santos en *Settings → Collaborators*.
8. Comprueba todo con un PR `chore(EM-1): prueba de CI` hacia `develop`.

**Criterios:**
- Dado un push directo a `main` o a `develop`, entonces GitHub lo rechaza (o, si Pro aún no está activo, queda registrado como regla del equipo).
- Dado un PR con el CI en rojo, entonces no se puede hacer merge.
- Dado un PR cuyo título contiene `EM-1`, entonces aparece enlazado en el ticket de Jira.

### EM-2 · Base de datos: esquema, RLS y seed mínimo
**Área:** bd · **Prioridad:** Debe · **Sprint:** 1 · **Depende de:** EM-1 · **Toca:** `supabase/`

**Objetivo:** Al terminar, `supabase db reset` deja en cualquier PC, en menos de un minuto, una base de datos idéntica a la de producción, con su seguridad y con usuarios de prueba.

**Historia:** Como equipo, queremos el esquema completo con su seguridad desde el día 1, para que nadie bloquee a nadie con cambios de base de datos.

**Incluye:** `supabase init`, una migración con las tablas, enums, checks y la extensión `vector`, y otra con los **catálogos**: carreras, habilidades y todos los distritos del Perú con su código UBIGEO del INEI ([arquitectura §5](arquitectura.md#5-modelo-de-datos)), todas las políticas RLS y los permisos por columna ([§6.1](arquitectura.md#61-rls-por-tabla)), el trigger de alta de usuario y el bucket `cvs` con sus políticas. También un seed mínimo (1 admin, 2 organizaciones verificadas, 1 sin verificar, 3 estudiantes y 5 ofertas) con **usuarios de prueba de contraseña conocida**, que usarán los tests de Playwright. En el Supabase remoto, el rol admin se asigna por SQL a la cuenta de Giancarlo M.
**No incluye:** la función de similitud (EM-18) ni el seed realista (EM-8).

**Cómo hacerlo:**
1. Instala Docker Desktop y Supabase CLI (ver README). En la raíz: `supabase init` y `supabase start`.
2. `supabase migration new em2_esquema`: los enums (`rol`, `tipo_oferta`, `modalidad` y los estados), las tablas de [arquitectura §5](arquitectura.md#5-modelo-de-datos) con sus `check`, `create extension if not exists vector` y `enable row level security` en todas las tablas.
3. En la misma migración: la función `es_admin()` (`security definer`, `set search_path = public`), las políticas de [§6.1](arquitectura.md#61-rls-por-tabla) y los permisos por columna: `revoke update on perfiles from authenticated;` y `grant update (nombre) on perfiles to authenticated;`. Lo mismo en `organizaciones`, sin `verificada`.
4. El trigger `after insert on auth.users` crea la fila de `perfiles` con `raw_user_meta_data->>'rol'`. Si el rol es `admin`, viene vacío o es desconocido, lanza `raise exception`.
5. El bucket `cvs`: privado, de 2 MB y solo `application/pdf`. Las políticas de `storage.objects` usan `(storage.foldername(name))[1] = auth.uid()::text` para el dueño. Agrega una de lectura para la organización cuando el estudiante postuló a una de sus ofertas.
6. `supabase migration new em2_catalogos`: unas 40 carreras y 60 habilidades (slugs en minúsculas, con guiones) y los ~1 890 distritos de `ubigeos`, con la columna `busqueda` en minúsculas y sin tildes ("ancon" tiene que encontrar Ancón). Usa la lista UBIGEO **del INEI**, no la de RENIEC, porque sus códigos son distintos. Genera los `insert` con un script.
7. `supabase/seed.sql`: los usuarios de prueba, insertados en `auth.users` y `auth.identities` con una contraseña conocida (`crypt('...', gen_salt('bf'))`), y 5 ofertas. El admin se crea como usuario normal y después se hace `update perfiles set rol = 'admin'`, igual que en producción. Anota los correos y la contraseña en el README.
8. Escribe los criterios como tests de pgTAP en `supabase/tests/` y córrelos con `supabase test db`.
9. Después del merge (lo hace el LT): crea el proyecto en supabase.com (plan Free, región São Paulo, la más cercana a Perú), ejecuta `supabase link --project-ref <ref>` y `supabase db push --remote`, y asígnale el rol admin a la cuenta de Giancarlo M.

**Criterios:**
- Dado un clon limpio, cuando se ejecuta `supabase db reset`, entonces se crea todo sin errores y se carga el seed.
- Dado un usuario autenticado, cuando intenta cambiar su `rol` o la columna `verificada` de su organización, entonces la base de datos lo rechaza.
- Dado un estudiante, cuando consulta `estudiantes`, entonces solo ve su propia fila.
- Dada una oferta en `borrador`, entonces ningún otro usuario puede leerla.
- Dado un registro con `rol = admin` en la metadata, entonces el alta falla.
- Dado un archivo que no es PDF, o que pesa más de 2 MB, entonces el bucket `cvs` lo rechaza. Un usuario solo puede escribir en `cvs/{su_id}/`.
- El catálogo `ubigeos` tiene todos los distritos del Perú, cada uno con un código de 6 dígitos, y los catálogos existen en el remoto después de `supabase db push --remote`.

### EM-3 · Contrato de la API y mocks
**Área:** api + web · **Prioridad:** Debe · **Sprint:** 1 · **Depende de:** EM-1 · **Toca:** `docs/api/openapi.yaml`, `web/src/lib/api.ts`

**Objetivo:** Al terminar, el front y el back pueden trabajar sin esperarse: el contrato dice exactamente qué recibe y qué devuelve cada endpoint, y la web ya puede llamarlos en modo simulado.

**Historia:** Como equipo, queremos el contrato de Flask definido y simulado, para que el front y el back avancen en paralelo.

**Incluye:** `openapi.yaml` con los 6 endpoints de [arquitectura §7](arquitectura.md#7-api-de-flask-resumen-del-contrato) (cuerpo, respuestas con ejemplos, errores y la regla de autorización de cada uno). También `api.ts` con funciones tipadas que envían el JWT y que, con `NEXT_PUBLIC_USE_MOCKS=true`, devuelven los ejemplos del contrato. Los ejemplos viven en `web/src/lib/mocks.ts` y los reutilizan los tests de Playwright (EM-6). Además, la generación de tipos con `npm run tipos` (en `web/`), y un paso del CI que falla si `web/src/types/supabase.ts` no coincide con las migraciones.

**Cómo hacerlo:**
1. Escribe `docs/api/openapi.yaml` (OpenAPI 3.1) con los 6 endpoints de [arquitectura §7](arquitectura.md#7-api-de-flask-resumen-del-contrato) y autenticación `bearer`. En cada uno: el cuerpo, la respuesta 200 con `example`, los errores con el esquema `{"error": string}` y, en `description`, quién puede llamarlo.
2. Valida con `npx @redocly/cli lint docs/api/openapi.yaml` y abre un primer PR solo con el contrato, para desbloquear a Flask cuanto antes.
3. Cuando EM-4 esté en `develop`: `web/src/lib/mocks.ts` con los ejemplos del contrato, y `web/src/lib/api.ts` con una función por endpoint (`procesarCv`, `regenerarEmbeddingEstudiante`, `regenerarEmbeddingOferta`, `recomendaciones`, `candidatos`) y sus tipos escritos a mano.
4. Cada función obtiene el token con `supabase.auth.getSession()` y llama a `${process.env.NEXT_PUBLIC_API_URL ?? ''}/api/...` con `Authorization: Bearer`. Si la respuesta no es 2xx, lanza un error con el texto de `{error}`. Con `NEXT_PUBLIC_USE_MOCKS=true`, devuelve el mock sin llamar a la red.
5. Agrega en `web/package.json` el script `"tipos": "cd .. && npx supabase gen types typescript > web/src/types/supabase.ts"` (en la CLI 3.x, `gen types` apunta a la base local por defecto).
6. Avisa en el chat del equipo que, desde ahora, cualquier cambio del contrato va en un PR propio.

**Criterios:**
- `npx @redocly/cli lint docs/api/openapi.yaml` pasa sin errores.
- Con mocks activos, cada función de `api.ts` devuelve datos válidos sin backend.
- Cada endpoint documenta quién puede llamarlo y sus errores 401, 403, 404 y 422.

### EM-4 · Base de la web
**Área:** web · **Prioridad:** Debe · **Sprint:** 1 · **Depende de:** EM-1 (y EM-2 para leer el rol) · **Toca:** `web/`

**Objetivo:** Al terminar, quien haga una pantalla parte de la misma base: tema visual, layout, navegación por rol, sesión y componentes compartidos listos.

**Historia:** Como equipo de frontend, queremos un esqueleto común con layout, navegación y sesión, para que todas las pantallas se vean y se comporten igual.

**Incluye:** `create-next-app` en `web/` (TypeScript, App Router, Tailwind y `src/`), shadcn/ui con el tema de [diseno.md](diseno.md) (colores, fuente Inter, favicon con el isotipo y los patrones de tarjeta, formulario y estado vacío), un layout responsive con navegación por rol (barra inferior en móvil), los clientes de Supabase con `@supabase/ssr`, la protección de rutas por rol, los componentes compartidos `SelectorUbicacion` (buscador de distritos de todo el Perú) y `GrillaBloques` (grilla de horario de 7 días × 3 franjas), que usan EM-10, EM-13 y EM-14, la redirección de `/api` a `localhost:5328` en desarrollo, `.env.example` y una página vacía por cada ruta de [arquitectura §4](arquitectura.md#4-estructura-de-carpetas).
**No incluye:** formularios (E1 y E2), Playwright (EM-6) ni la PWA (EM-24).

**Cómo hacerlo:**
1. En la raíz: `npx create-next-app@latest web` con TypeScript, ESLint, Tailwind, la carpeta `src/`, App Router y el alias `@/*`.
2. `cd web && npx shadcn@latest init`, y después `npx shadcn@latest add button card input label textarea checkbox badge sonner command popover dialog`. Aplica el tema de [diseno.md §7](diseno.md) y la fuente Inter en `layout.tsx` (`<html lang="es">`), y copia `docs/marca/isotipo.svg` a `src/app/icon.svg`.
3. `npm install @supabase/supabase-js @supabase/ssr`. Crea `src/lib/supabase/client.ts` y `server.ts` según la guía oficial de Supabase para Next.js (App Router), junto con el middleware que refresca la sesión (en Next 16 ese archivo se llama `proxy.ts`).
4. Protección por rol en los layouts: `estudiante/layout.tsx`, `organizacion/layout.tsx` y `admin/layout.tsx` leen en el servidor el usuario y su rol, y redirigen con `redirect()` si no corresponde.
5. Navegación: barra inferior fija en móvil (`md:hidden`, con `pb-[env(safe-area-inset-bottom)]`) y menú lateral desde `md`, con los íconos de Lucide de [diseno.md §5](diseno.md).
6. Una página vacía (título + "En construcción") por cada ruta de [arquitectura §4](arquitectura.md#4-estructura-de-carpetas), para que los demás solo llenen la suya.
7. Los componentes compartidos en `src/components/`:
   - `TarjetaOferta`, con y sin puntaje.
   - `EstadoVacio`.
   - `GrillaBloques`: botones con `aria-pressed`, de 44 px como mínimo, y un modo de solo lectura.
   - `SelectorUbicacion`: un combobox que busca en `ubigeos.busqueda` con `ilike`, trae como máximo 20 resultados y muestra "Distrito, Provincia, Departamento".
8. En `next.config.ts`, el rewrite de `/api/:path*` a `http://127.0.0.1:5328/api/:path*`, solo cuando `NODE_ENV === 'development'`. Crea `.env.example` con las variables de [arquitectura §10.1](arquitectura.md#101-variables).
9. Revisa a 360 y 1280 px y abre el PR.

**Criterios:**
- Dado un visitante sin sesión, cuando entra a `/estudiante/...`, entonces se le redirige a `/login`.
- Dado un estudiante, cuando entra a `/organizacion/...` o a `/admin/...`, entonces se le redirige a su propio inicio.
- A 360 px no hay scroll horizontal y la navegación se usa con el pulgar. A 1280 px se ve la navegación completa.
- `npm run lint` y `npx tsc --noEmit` pasan.
- No hay colores escritos a mano en los componentes: solo los tokens del tema.

### EM-5 · Base de la API
**Área:** api · **Prioridad:** Debe · **Sprint:** 1 · **Depende de:** EM-1 · **Toca:** `api/`

**Objetivo:** Al terminar, existe un Flask mínimo y seguro al que se le agregan endpoints sin rehacer la autenticación, la configuración ni los tests.

**Historia:** Como equipo de IA, queremos un esqueleto de Flask con autenticación, configuración y tests, para implementar los endpoints sin rehacer la base.

**Incluye:** `app.py` con un Blueprint `/api` y `GET /api/health`, `auth.py` con el decorador `@requiere_usuario(rol)` (valida el JWT con `supabase.auth.get_user` y lee el rol), un cliente de Supabase con service role, `config.py` (pesos, modelos, `SIM_MIN` y `SIM_MAX`), `ia.py` con `IA_MODO=fake`, pytest configurado, `requirements.txt` y `.env.example`.

**Cómo hacerlo:**
1. En `api/`: crea el entorno con `python -m venv .venv` e instala `flask supabase openai pypdf pytest`. En `requirements.txt` pon solo esas 5 dependencias, cada una con su versión exacta.
2. `app.py`: `app = Flask(__name__)`, un Blueprint con `url_prefix="/api"` y `GET /health`, que responde `{"ok": true}`. Registra manejadores de error que siempre devuelvan JSON `{"error": "..."}`, nunca HTML.
3. `config.py`: lee las variables de [arquitectura §10.1](arquitectura.md#101-variables) y define `PESOS = {"similitud": 0.5, "obligatorias": 0.2, "horario": 0.15, "cercania": 0.15}`, `SIM_MIN = 0.2` y `SIM_MAX = 0.7`.
4. Un único cliente de Supabase con la service role key: `create_client(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)`.
5. `auth.py`: el decorador `@requiere_usuario("estudiante")`:
   - Lee `Authorization: Bearer` y valida el token con `supabase.auth.get_user(token)`. Si falla, responde 401.
   - Lee el rol en `perfiles`. Si no coincide, responde 403.
   - Deja `g.usuario = {"id": ..., "rol": ...}`.
6. `ia.py`: `embedding(texto)` y `explicar(datos)`. Con `IA_MODO=fake`, el embedding sale de `random.Random(hashlib.sha256(texto.encode()).digest())`: 1536 números, normalizados, siempre iguales para el mismo texto. La explicación es un texto fijo.
7. `tests/conftest.py` fija `IA_MODO=fake` y simula el cliente de Supabase con `monkeypatch`. Escribe un test por criterio, más uno para `/api/health`.
8. Pruébalo en local con `flask --app app run --port 5328` y abre `http://127.0.0.1:5328/api/health`.

**Criterios:**
- Sin token → 401. Con un token inválido → 401. Con un rol incorrecto → 403. Hay tests con el cliente de Supabase simulado.
- Con `IA_MODO=fake`, `ia.embedding("x")` devuelve siempre el mismo vector de 1536 dimensiones para el mismo texto, sin llamar a OpenAI.
- `pytest` pasa en el CI sin ningún secreto.

### EM-6 · Pruebas E2E con Playwright
**Área:** web + plataforma · **Prioridad:** Debe · **Sprint:** 1 · **Depende de:** EM-2, EM-3, EM-4 · **Toca:** `web/playwright.config.ts`, `web/e2e/`, `.github/workflows/`

**Objetivo:** Al terminar, cada criterio de la web se prueba solo, en móvil y en escritorio, en tu PC y en cada PR.

**Historia:** Como equipo, queremos que cada criterio de la web sea un test automático en móvil y escritorio, para detectar regresiones antes del merge.

**Incluye:** `npm init playwright@latest` en `web/`, con solo Chromium. Dos proyectos: `movil` (360 × 740, `isMobile`, `hasTouch`) y `escritorio` (1280 × 800). Un `webServer` que levanta `npm run dev`. Los ayudantes de `web/e2e/utils.ts`: `iniciarSesion(page, rol)` (con los usuarios del seed), `sinScrollHorizontal(page)` y `simularApi(page, respuestas?)`. Este último intercepta `/api/**` y responde con los ejemplos del contrato, o con la respuesta que le pases (por ejemplo, un 422) para probar errores. Un test de humo y un job de CI que corre Supabase CLI → `supabase start` → `supabase db reset` → `npx playwright install --with-deps chromium` → `npx playwright test`, y sube el reporte HTML como artefacto si falla. Ver [arquitectura §11](arquitectura.md#11-pruebas).

**Cómo hacerlo:**
1. `cd web && npm init playwright@latest`: TypeScript, carpeta `e2e`, **sin** el workflow de GitHub (lo escribimos nosotros) y con la instalación de navegadores.
2. En `playwright.config.ts`:
   - `testDir: 'e2e'`.
   - Los proyectos `movil` (`viewport: { width: 360, height: 740 }`, `isMobile: true`, `hasTouch: true`) y `escritorio` (1280 × 800), los dos en Chromium.
   - `webServer: { command: 'npm run dev', url: 'http://localhost:3000', reuseExistingServer: !process.env.CI }`.
   - `retries: process.env.CI ? 1 : 0` y el reporte `html` configurado para que no se abra solo.
3. `e2e/utils.ts` con tres ayudantes:
   - `iniciarSesion(page, rol)`, con los usuarios del seed.
   - `sinScrollHorizontal(page)`, que compara `document.documentElement.scrollWidth` con `window.innerWidth`.
   - `simularApi(page, respuestas?)`, que con `page.route('**/api/**')` responde con los ejemplos de `src/lib/mocks.ts` o con la respuesta que le pases.
4. `e2e/humo.spec.ts`: el inicio carga, `/login` es accesible, `iniciarSesion` funciona con los 3 roles y no hay scroll horizontal en `movil`.
5. En `package.json`, agrega el script `"e2e": "playwright test"`.
6. En `ci.yml`, el job `e2e`: `supabase/setup-cli@v1` → `supabase start` → `supabase db reset` → variables tomadas de `supabase status -o env` → `npm ci` → `npx playwright install --with-deps chromium` → `npm run e2e` → `actions/upload-artifact` con `playwright-report/` si algo falla.
7. Abre un PR de prueba que rompa `/login`, comprueba que el CI queda en rojo y ciérralo sin hacer merge.

**Criterios:**
- `npx playwright test` pasa en local en los dos proyectos.
- El test de humo comprueba que el inicio carga, que `/login` es accesible e `iniciarSesion` funciona con los 3 roles, y que no hay scroll horizontal en `movil`.
- Dado un PR que rompe la página de login, entonces el CI queda en rojo y el reporte se puede descargar.

### EM-7 · Despliegue en Vercel con preview por PR
**Área:** plataforma · **Prioridad:** Debe · **Sprint:** 1 · **Depende de:** EM-4, EM-5 · **Toca:** `vercel.json`, configuración de Vercel

**Objetivo:** Al terminar, cada PR tiene una URL donde funcionan juntas la web y la API, y cada merge a `main` se publica solo.

**Historia:** Como equipo, queremos un preview por PR y producción automática, para revisar cada cambio funcionando.

**Incluye:** probar el plan A con Services ([arquitectura §10.3](arquitectura.md#103-despliegue)), con un máximo de medio día. Si no funciona, pasar al plan B. También las variables de entorno para Preview y Production, y anotar la decisión final en `arquitectura.md`.

**Cómo hacerlo:**
1. Con tu cuenta personal en vercel.com, importa el repo `encajamatch` (plan Hobby).
2. Plan A: crea `vercel.json` en la raíz con `services` y `rewrites` ([arquitectura §10.3](arquitectura.md#103-despliegue)). Despliega un preview y prueba `/` y `/api/health`.
3. Si Flask recibe la ruta sin el prefijo `/api`, ajusta el `url_prefix` del Blueprint: es una sola línea.
4. Si en medio día el plan A no funciona, pasa al plan B:
   - Dos proyectos, con *Root Directory* `web/` y `api/`.
   - `NEXT_PUBLIC_API_URL` apuntando a la API.
   - CORS solo para los dominios de la web.
   - *Deployment Protection* desactivada en el proyecto de la API.
5. Carga las variables de [arquitectura §10.1](arquitectura.md#101-variables) en *Production* y en *Preview*. Usa `IA_MODO=fake` en Preview hasta que haya una clave de OpenAI.
6. En *Settings → Deployment Protection*, desactiva *Vercel Authentication* para los previews. En Hobby solo tú eres miembro del proyecto, así que con la protección activa nadie más del equipo podría abrirlos. La app ya exige iniciar sesión.
7. Revisa que la clave secreta no llegue al navegador: en el preview, abre *DevTools → Sources* y busca su valor (o `sb_secret_`, si usas las claves nuevas de Supabase).
8. Anota en [arquitectura.md](arquitectura.md) si quedó el plan A o el B.

**Criterios:**
- Dado un PR de **cualquier** integrante del equipo, entonces Vercel publica un preview que cualquier integrante puede abrir, donde carga la web y `GET /api/health` responde 200.
- Dado un merge a `main`, entonces se despliega producción.
- La service role key no aparece en el JavaScript que recibe el navegador (se comprueba buscando su prefijo en las fuentes de la página).

### EM-8 · Seed realista y set de evaluación
**Área:** bd + api · **Prioridad:** Debe · **Sprint:** 1 · **Depende de:** EM-2 · **Toca:** `supabase/seed.sql`, `api/tests/evaluacion.json`, `supabase/tests/em8_evaluacion_test.sql`

**Objetivo:** Al terminar, hay datos de prueba creíbles para desarrollar y para la demo, y un set de pares marcados a mano para medir si el matching acierta (la medición la hace EM-32).

**Historia:** Como equipo, queremos datos de prueba creíbles y un set que mida el matching, para demostrar con números que funciona.

**Incluye:** unos 20 estudiantes y unas 20 ofertas **ficticios** y variados (carreras, modalidades, horarios y ubicaciones en al menos 5 departamentos), con los usuarios de prueba documentados en el README. También `evaluacion.json`: 10 estudiantes con su oferta correcta marcada a mano y el porqué. El script que mide el top 3 y la calibración son de EM-32.

**Cómo hacerlo:**
1. Diséñalos primero en una tabla: 20 estudiantes y 20 ofertas con carreras variadas, ciclos del 4 al 10, las 3 modalidades, horarios distintos y ubicaciones en al menos 5 departamentos (por ejemplo Lima, Arequipa, Cusco, La Libertad y Piura).
2. Elige 10 pares "estudiante → oferta correcta" que una persona reconocería sin dudar. Cada estudiante del set debe tener **al menos 4 ofertas publicadas que pasen sus filtros duros** ([arquitectura §8.2](arquitectura.md#82-capa-1-filtros-duros-matchingpasa_filtros)). Si no, el top 3 sale perfecto con cualquier embedding y no mide nada. Agrega 2 o 3 trampas que **pasen los filtros** pero encajen peor que la correcta, por ejemplo con un horario que coincide solo en parte o con una habilidad obligatoria que falta. Una trampa que no pasa los filtros no prueba nada, porque se descarta antes del puntaje.
3. Pásalo a `supabase/seed.sql` con **UUID fijos**, para poder referenciarlos. Cada estudiante necesita su usuario en `auth.users` (como en EM-2). La IA puede redactar presentaciones y CV realistas pero ficticios. `cv_texto` se siembra directo, sin PDF.
4. Crea `api/tests/evaluacion.json` con el formato `[{"estudiante_id": "...", "oferta_id": "...", "por_que": "..."}]`.
5. Agrega `api/tests/test_evaluacion.py`: comprueba que `evaluacion.json` tiene 10 pares y que cada UUID aparece en `supabase/seed.sql`. Así el set no se rompe si alguien cambia el seed.
6. Agrega `supabase/tests/em8_evaluacion_test.sql` (pgTAP). Para cada `estudiante_id` del set, cuenta las ofertas publicadas que pasan los filtros de §8.2 (tipo, modalidad, bloques comunes, horas, ciclo, carrera y departamento si no es remota). El test falla si alguno tiene menos de 4.
7. Comprueba que `supabase db reset`, `npx supabase test db` y `npm run e2e` siguen en verde, y documenta los usuarios de prueba en el README.

**Criterios:**
- `supabase db reset` carga el seed sin errores y no rompe los tests de Playwright.
- Ningún dato pertenece a personas reales.
- `evaluacion.json` tiene 10 pares, cada uno con su porqué, y un test comprueba que sus UUID existen en el seed.
- Cada estudiante del set tiene al menos 4 ofertas publicadas que pasan sus filtros duros (lo comprueba el test pgTAP), y las trampas también los pasan.

---

## E1 · Usuarios

### EM-9 · Registro e inicio de sesión con rol
**Área:** web · **Prioridad:** Debe · **Sprint:** 1 · **Depende de:** EM-2, EM-4 · **Toca:** `web/src/app/(auth)/`

**Objetivo:** Al terminar, cualquier persona crea su cuenta con el rol correcto e inicia sesión desde el móvil.

**Historia:** Como visitante, quiero registrarme como estudiante o como organización, para usar la plataforma según mi rol.

**Incluye:** `/registro` (nombre, apellidos, email, contraseña con su confirmación y rol), la opción de mostrar la contraseña, `/login`, cerrar sesión, la redirección al inicio de cada rol (o a `?volver=` si viene en la URL), el aviso de privacidad debajo del botón de registro (texto A) y la página `/privacidad` (texto E). Los textos están en [consentimientos.md](consentimientos.md).
**No incluye:** login social ni recuperación de contraseña.

**Cómo hacerlo:**
1. `/registro`: nombre y apellidos (dos campos, hasta 50 caracteres cada uno, solo letras con tildes y ñ, espacios, apóstrofo y guion; los espacios repetidos se juntan), correo, contraseña (mínimo 8 caracteres), confirmación de contraseña y el rol, como dos opciones grandes ("Soy estudiante" y "Soy organización"). Cada campo de contraseña tiene un botón de ojo para mostrarla u ocultarla. Si las contraseñas no coinciden: "Las contraseñas no coinciden.". Al enviar: `supabase.auth.signUp({ email, password, options: { data: { rol, nombre: "<nombre> <apellidos>" } } })`. El trigger de EM-2 crea el perfil; `perfiles.nombre` guarda el nombre completo.
2. Debajo del botón, el texto A de [consentimientos.md](consentimientos.md), con el enlace a `/privacidad`.
3. `/login` con `signInWithPassword`. Ante cualquier error, el mismo mensaje: "Correo o contraseña incorrectos".
4. Después de entrar: si la URL trae `?volver=` y es una ruta interna (empieza con `/`), ve ahí. Si no, al inicio de su rol: `/estudiante/perfil`, `/organizacion/perfil` o `/admin`.
5. "Cerrar sesión" en el menú: `signOut()` y vuelta a `/`.
6. `/privacidad`: una página estática con el texto E, con `id="cv"` e `id="visibilidad"` en las secciones correspondientes.
7. Pídele al LT que desactive *Confirm email* en el Supabase remoto (*Authentication → Sign In / Providers → Email*). El correo gratuito de Supabase permite muy pocos envíos por hora y bloquearía la demo.
8. `e2e/em9-registro.spec.ts`: un test por criterio.

**Criterios:**
- Dado un visitante, cuando se registra como estudiante, entonces queda con rol `estudiante` y llega a `/estudiante/perfil`.
- Dadas credenciales incorrectas, entonces ve "Correo o contraseña incorrectos", sin revelar qué dato falló.
- El formulario no ofrece el rol admin.
- Si las dos contraseñas no coinciden, no se crea la cuenta y ve «Las contraseñas no coinciden».
- El botón del ojo muestra y oculta la contraseña.
- Si el nombre o los apellidos tienen números o símbolos, no se crea la cuenta y ve «Usa solo letras en tu nombre y apellidos».
- Se puede usar a 360 px.

### EM-10 · Perfil de estudiante
**Área:** web · **Prioridad:** Debe · **Sprint:** 1 · **Depende de:** EM-2, EM-4 · **Toca:** `web/src/app/estudiante/perfil/`

**Objetivo:** Al terminar, el estudiante deja su perfil completo en pocos minutos desde el móvil, y ese perfil alimenta el matching.

**Historia:** Como estudiante, quiero registrar mi carrera, mis habilidades y mi disponibilidad, para recibir ofertas que encajen conmigo.

**Incluye:** carrera (del catálogo), ciclo, habilidades (selección múltiple del catálogo), tipos de oferta buscados, modalidades aceptadas, ubicación (con `SelectorUbicacion`), **grilla de disponibilidad de 7 días × 3 franjas**, horas por semana, presentación breve y la casilla de visibilidad, desmarcada por defecto (texto C de [consentimientos.md](consentimientos.md)). Al guardar, llama a `api.regenerarEmbeddingEstudiante()`.
**No incluye:** CV (EM-11) ni recomendaciones (EM-20).

**Cómo hacerlo:**
1. `/estudiante/perfil` carga su fila de `estudiantes` (si no existe, el formulario sale vacío). Guarda con `insert` la primera vez y con `update` después: el `upsert` pide permiso de UPDATE sobre `id`, y los permisos por columna de EM-2 no lo dan.
2. El formulario tiene estas secciones:
   - **Académico:** carrera (del catálogo) y ciclo, de 1 a 12.
   - **Habilidades:** selección múltiple con búsqueda. Las elegidas se muestran como chips.
   - **Qué buscas:** tipos de oferta y modalidades.
   - **Ubicación:** `SelectorUbicacion`.
   - **Disponibilidad:** `GrillaBloques` y horas por semana, de 1 a 48.
   - **Sobre ti:** presentación, con un máximo de 500 caracteres.
   - **Visibilidad:** texto C de [consentimientos.md](consentimientos.md), desmarcada.
3. Valida antes de guardar: al menos un bloque, la carrera, el ciclo, al menos un tipo y al menos una modalidad. Cada mensaje va debajo de su campo.
4. Después de guardar, llama a `api.regenerarEmbeddingEstudiante()`. Si falla, muestra el aviso con un botón "Reintentar" (los datos ya quedaron guardados).
5. En móvil, el botón "Guardar perfil" va al final y ocupa todo el ancho.
6. `e2e/em10-perfil-estudiante.spec.ts`: un test por criterio. El fallo de la API se simula con `simularApi(page, { status: 500 })`.

**Criterios:**
- Dado que no marca ninguna franja, cuando intenta guardar, entonces no puede y ve el motivo.
- Las habilidades solo se eligen del catálogo; no se acepta texto libre.
- Dado que guarda bien pero falla la llamada a la API, entonces los datos quedan guardados y aparece el aviso "No pudimos actualizar tus recomendaciones; reintenta".
- La grilla de disponibilidad se puede usar al tacto a 360 px.
- Escribiendo "cayma" en la ubicación aparece "Cayma, Arequipa, Arequipa".

### EM-11 · Subida de CV
**Área:** web · **Prioridad:** Debe · **Sprint:** 1 · **Depende de:** EM-2, EM-4 · **Toca:** `web/src/app/estudiante/cv/`

**Objetivo:** Al terminar, el estudiante sube su CV con consentimiento informado y sabe si se procesó bien.

**Historia:** Como estudiante, quiero subir mi CV en PDF, para que el matching considere mi experiencia.

**Incluye:** subir, reemplazar y eliminar `cvs/{user_id}/cv.pdf`, una casilla de **consentimiento obligatoria** (Ley N.° 29733) que guarda `consentimiento_cv_en` (texto B de [consentimientos.md](consentimientos.md)), una llamada a `api.procesarCv()` y el estado del procesamiento (pendiente, listo o error).

**Cómo hacerlo:**
1. `/estudiante/cv` muestra la casilla de consentimiento (texto B de [consentimientos.md](consentimientos.md)). Mientras no esté marcada, el selector de archivo está deshabilitado.
2. Antes de subir, valida en el navegador que `file.type === 'application/pdf'` y que `file.size <= 2 * 1024 * 1024`. El bucket lo vuelve a validar.
3. Sube el archivo a la ruta `{user_id}/cv.pdf` del bucket `cvs`, con `upsert: true`, y guarda `cv_path` y `consentimiento_cv_en`.
4. Llama a `api.procesarCv()` y muestra el estado: "Procesando…", y después "Listo" o el mensaje del 422.
5. "Eliminar CV" pide confirmación en un diálogo. Al confirmar, borra el archivo, pone en `null` `cv_path`, `cv_texto` y `consentimiento_cv_en`, y llama a `api.regenerarEmbeddingEstudiante()`.
6. `e2e/em11-cv.spec.ts`, con un PDF de prueba en `e2e/fixtures/`. Los archivos inválidos se generan en el propio test (con `Buffer`) y el 422 se simula con `simularApi`.

**Criterios:**
- Sin el consentimiento marcado, el botón de subir está deshabilitado.
- Si el archivo no es PDF o pesa más de 2 MB, se rechaza con un mensaje claro.
- Si la API responde 422, se muestra "Tu CV parece una imagen escaneada; sube un PDF con texto".
- Al eliminar el CV se borran el archivo y `cv_texto`, y se regenera el embedding sin el CV.

### EM-12 · Perfil de organización
**Área:** web · **Prioridad:** Debe · **Sprint:** 1 · **Depende de:** EM-2, EM-4 · **Toca:** `web/src/app/organizacion/perfil/`

**Objetivo:** Al terminar, la organización completa sus datos, acepta el compromiso de uso de datos y sabe en qué estado está su verificación.

**Historia:** Como organización, quiero registrar mis datos, para que el admin me verifique y pueda publicar.

**Incluye:** nombre, tipo (empresa u ONG), RUC opcional, descripción, la casilla de compromiso de uso de datos, que guarda `compromiso_datos_en` (texto D de [consentimientos.md](consentimientos.md)), y el aviso "Cuenta pendiente de verificación" mientras `verificada = false`.
**No incluye:** el panel de verificación (EM-25).

**Cómo hacerlo:**
1. `/organizacion/perfil`: nombre, tipo (empresa u ONG, como dos opciones), RUC opcional (`inputMode="numeric"`, exactamente 11 dígitos) y descripción.
2. La casilla de compromiso (texto D de [consentimientos.md](consentimientos.md)) es obligatoria y guarda `compromiso_datos_en`.
3. Guarda en `organizaciones` con `id = user.id`: `insert` la primera vez y `update` después. No uses `upsert`: pide permiso de UPDATE sobre `id`, y los permisos por columna de EM-2 no lo dan (responde 42501).
4. Mientras `verificada = false`, muestra el aviso "Cuenta pendiente de verificación", con el color de aviso y un ícono. Cuando ya está verificada, muestra "Organización verificada".
5. `e2e/em12-perfil-organizacion.spec.ts`. El caso de `verificada` ya lo cubre el test de pgTAP de EM-2, así que no hace falta repetirlo.

**Criterios:**
- Dada una organización recién registrada, entonces ve el aviso de pendiente.
- Si escribe un RUC, debe tener 11 dígitos.
- Sin marcar el compromiso de uso de datos, no se puede guardar el perfil.
- Una organización no puede marcarse a sí misma como verificada (lo comprueba la RLS de EM-2).

### EM-33 · Mi cuenta: nombre y contraseña
**Área:** web · **Prioridad:** Debería · **Sprint:** 2 · **Depende de:** EM-9 · **Toca:** `web/src/components/datos-de-cuenta.tsx` y las páginas de perfil de estudiante y de organización (solo para mostrarlo)

**Objetivo:** Al terminar, cualquier usuario corrige su nombre y cambia su contraseña sin pedírselo al equipo.

**Historia:** Como usuario, quiero corregir mi nombre y cambiar mi contraseña, para mantener mi cuenta al día y segura.

**Incluye:** editar el nombre completo (`perfiles.nombre`, que ya tiene permiso de UPDATE desde EM-2) y cambiar la contraseña, para estudiantes y organizaciones.
**No incluye:** cambiar el correo (Supabase lo confirma por correo, y esa confirmación está desactivada para la demo) ni recuperar la contraseña (fuera del MVP, [visión](vision.md)).

**Cómo hacerlo:**
1. `src/components/datos-de-cuenta.tsx`: una sección "Mi cuenta" con dos formularios, "Nombre y apellidos" y "Cambiar contraseña". Se muestra al final de `/estudiante/perfil` y de `/organizacion/perfil`, después del formulario del perfil.
2. Nombre: un solo campo de hasta 101 caracteres, con la misma validación que el registro (EM-9). Guarda con `update` en `perfiles`.
3. Contraseña: la actual, la nueva (mínimo 8 caracteres) y su confirmación, con el botón del ojo de EM-9. Comprueba la actual con `signInWithPassword` y después llama a `supabase.auth.updateUser({ password })`.
4. `e2e/em33-mi-cuenta.spec.ts`, con un usuario nuevo por test (`registrarEstudiante` de `e2e/utils.ts`).

**Criterios:**
- Dado un estudiante o una organización, cuando cambia su nombre y guarda, entonces lo ve actualizado al volver a entrar.
- Un nombre con números o símbolos no se guarda, y ve el motivo.
- Con la contraseña actual incorrecta, la contraseña no cambia y ve «La contraseña actual no es correcta».
- Después de cambiarla, inicia sesión con la nueva y ya no con la anterior.
- Se puede usar a 360 px.

### EM-34 · Qué tan completo está el perfil
**Área:** web · **Prioridad:** Debería · **Sprint:** 2 · **Depende de:** EM-10 · **Toca:** `web/src/app/estudiante/perfil/`

**Objetivo:** Al terminar, el estudiante ve qué tan completo está su perfil y qué le falta, y entiende que completarlo mejora sus recomendaciones.

**Historia:** Como estudiante, quiero saber qué le falta a mi perfil, para recibir mejores recomendaciones.

**Incluye:** una barra con el porcentaje, que va de rojo a verde, y la lista de lo que falta, arriba de `/estudiante/perfil`. Cuenta seis partes con el mismo peso: los datos obligatorios del perfil guardados, las habilidades, la ubicación, las horas por semana, la presentación y el CV (`cv_path`).
**No incluye:** el DNI ni otros datos personales (descartado, ver [cambios-de-alcance.md](cambios-de-alcance.md)), ni mostrar el porcentaje a las organizaciones.

**Cómo hacerlo:**
1. En `perfil.ts`, una función pura `completitud(datos, tieneCv)` que devuelve el porcentaje y la lista de lo que falta. La página lee también `cv_path`.
2. Un componente con la barra y el texto. El porcentaje va en texto, no solo en color: «Tu perfil está al 67 %. Complétalo para recibir mejores recomendaciones. Te falta: tu CV y tu presentación.». Con todo: «Tu perfil está completo.». Cada cosa que falta enlaza a su campo, y la del CV a `/estudiante/cv`.
3. El mensaje tiene que ser cierto: las habilidades, la presentación y el CV entran en el embedding, y la ubicación y las horas en los filtros. No digas que la organización "valida" o "verifica" al estudiante.
4. La barra se actualiza al guardar, sin recargar la página.
5. `e2e/em34-perfil-completo.spec.ts`, con un usuario nuevo por test (`registrarEstudiante`).

**Criterios:**
- Dado un estudiante nuevo, entonces ve la barra en 0 % y la lista de lo que le falta.
- Cuando guarda su presentación, el porcentaje sube sin recargar la página.
- Con todo completo, la barra está en verde y dice «Tu perfil está completo».
- El porcentaje se lee en texto, no solo por el color.
- Se ve a 360 px sin scroll horizontal.

---

## E2 · Ofertas

### EM-13 · Crear y editar oferta
**Área:** web · **Prioridad:** Debe · **Sprint:** 1 · **Depende de:** EM-2, EM-4 · **Toca:** `web/src/app/organizacion/ofertas/`

**Objetivo:** Al terminar, una organización verificada publica, en un formulario claro, una oferta con todo lo que el matching necesita.

**Historia:** Como organización verificada, quiero publicar una oferta estructurada, para recibir postulantes que encajen.

**Incluye:** un formulario por secciones con todos los campos de `ofertas` (tipo, perfil, actividades, horario, presencialidad con `SelectorUbicacion` y condiciones), validaciones, guardar como `borrador` o `publicada`, y edición. Después de publicar o editar, llama a `api.regenerarEmbeddingOferta(id)`.
**No incluye:** el listado público (EM-15) ni la lógica de embeddings (EM-17).

**Cómo hacerlo:**
1. Rutas: `/organizacion/ofertas` (sus ofertas con su estado), `/organizacion/ofertas/nueva` y `/organizacion/ofertas/[id]/editar`. Estas dos últimas usan el mismo componente de formulario.
2. El formulario tiene estas secciones:
   - **Tipo.**
   - **Perfil requerido:** carreras, ciclo mínimo, y habilidades obligatorias y deseables, todo del catálogo.
   - **Actividades y responsabilidades.**
   - **Horario:** `GrillaBloques`, horas por semana, fecha de inicio y duración.
   - **Presencialidad:** modalidad; `SelectorUbicacion` y dirección si no es remota; días presenciales si es híbrida.
   - **Condiciones:** vacantes, fecha límite, subvención (solo si no es voluntariado) y beneficios.
3. Valida en el cliente. Los `check` de la base de datos son la segunda barrera: si alguno falla, muestra un mensaje entendible, nunca el error de Postgres.
4. Botones "Guardar borrador" y "Publicar". Si la organización no está verificada, "Publicar" está deshabilitado y se ve el aviso.
5. Después de publicar, o de editar una oferta ya publicada, llama a `api.regenerarEmbeddingOferta(id)`.
6. En móvil, las secciones van una debajo de otra y los botones al final.
7. `e2e/em13-oferta.spec.ts`: un test por criterio, usando la organización verificada y la no verificada del seed.

**Criterios:**
- Dada una organización verificada, cuando completa los campos obligatorios y publica, entonces la oferta queda `publicada`.
- Dada una organización no verificada, cuando intenta publicar, entonces no puede y ve "Cuenta pendiente de verificación".
- Dada una oferta presencial o híbrida sin ubicación, entonces no se puede guardar.
- Dado el tipo `voluntariado`, entonces el campo de subvención no es obligatorio.
- Una organización no puede editar ofertas de otra (lo garantiza la RLS).
- El formulario se puede completar en un móvil de 360 px.

### EM-14 · Detalle de oferta
**Área:** web · **Prioridad:** Debe · **Sprint:** 2 · **Depende de:** EM-2, EM-4 · **Toca:** `web/src/app/(publico)/ofertas/[id]/`

**Objetivo:** Al terminar, un estudiante entiende la oferta completa en una sola pantalla y tiene a mano el botón para postular.

**Historia:** Como estudiante, quiero ver todo sobre una oferta, para decidir si postulo.

**Incluye:** todos los bloques de la oferta, la organización (indicando si está verificada), el horario como grilla y el botón "Postular" (la acción está en EM-22).

**Cómo hacerlo:**
1. `/ofertas/[id]` es un Server Component que carga la oferta, su organización y el nombre del distrito. Si no existe o quien la pide no puede verla, `notFound()`.
2. Muestra: título, organización (con el check si está verificada), chips, actividades y responsabilidades, perfil requerido (obligatorias y deseables por separado), horario con `GrillaBloques` en modo lectura, ubicación y condiciones.
3. Botón "Postular": a un visitante lo lleva a `/login?volver=/ofertas/[id]`. Para un estudiante, el botón queda listo para que EM-22 le conecte la acción.
4. El título de la pestaña es el de la oferta (`generateMetadata`), útil para compartir el enlace.
5. `e2e/em14-detalle-oferta.spec.ts`.

**Criterios:**
- Si la oferta no existe o es un borrador ajeno, se muestra 404.
- Dado un visitante sin sesión, cuando pulsa "Postular", entonces va a `/login` y después vuelve a la oferta.
- El botón "Postular" solo se ve para estudiantes y visitantes.

### EM-15 · Listado público con filtros
**Área:** web · **Prioridad:** Debe · **Sprint:** 2 · **Depende de:** EM-2, EM-4 · **Toca:** `web/src/app/(publico)/ofertas/`

**Objetivo:** Al terminar, cualquiera explora las ofertas vigentes y las filtra, y un enlace con filtros se puede compartir.

**Historia:** Como visitante, quiero explorar y filtrar ofertas, para encontrar oportunidades sin registrarme.

**Incluye:** tarjetas de oferta, filtros (tipo, modalidad, carrera y departamento) que se reflejan en la URL, y paginación simple.

**Cómo hacerlo:**
1. `/ofertas` es un Server Component que lee `searchParams`: `tipo`, `modalidad`, `carrera`, `departamento` y `pagina`.
2. La consulta base pide `estado = 'publicada'` y `fecha_limite >= hoy`. Los filtros:
   - Tipo y modalidad: `eq`.
   - Carrera: que `carreras` la contenga o esté vacío.
   - Departamento: el prefijo del UBIGEO (`ubigeo like '15%'` es Lima).
3. Páginas de 12 resultados con `range()`, con enlaces "Anterior" y "Siguiente".
4. Los filtros son un `<form method="get">`, que funciona incluso sin JavaScript. En móvil van dentro de un panel "Filtros" que se despliega.
5. Las tarjetas son `TarjetaOferta` sin puntaje. Si no hay resultados, `EstadoVacio`.
6. `e2e/em15-listado.spec.ts`.

**Criterios:**
- Las ofertas en borrador o vencidas (`fecha_limite < hoy`) nunca aparecen.
- Los filtros se combinan con Y. Si no hay resultados, se muestra un estado vacío.
- Al copiar la URL con filtros y abrirla, se ven los mismos resultados.
- Una columna a 360 px y dos o más a 1280 px.

---

### EM-35 · Accesos desde «Mis ofertas»
**Área:** web · **Prioridad:** Debe · **Sprint:** 2 · **Depende de:** EM-13, EM-23 · **Toca:** `web/src/app/organizacion/ofertas/page.tsx`

**Objetivo:** Al terminar, la organización llega desde «Mis ofertas» a los postulantes y a los candidatos sugeridos de cada oferta, sin escribir la URL.

**Historia:** Como organización, quiero entrar desde mis ofertas a sus postulantes y candidatos, para revisarlos sin buscar la página.

**Incluye:** en cada tarjeta de `/organizacion/ofertas`, un enlace «Postulantes (N)» a `/organizacion/ofertas/[id]/postulaciones` y otro «Candidatos» a `/organizacion/ofertas/[id]/candidatos`.
**No incluye:** cambios en las páginas de postulaciones (EM-23) ni de candidatos (EM-21).

**Cómo hacerlo:**
1. En la consulta de `ofertas/page.tsx`, agrega el conteo embebido `postulaciones(count)`. La RLS de EM-2 ya deja contar solo las postulaciones de las ofertas propias.
2. «Postulantes (N)» aparece en toda oferta que no sea borrador, porque una oferta cerrada o despublicada puede tener postulaciones que responder.
3. «Candidatos» aparece solo en las ofertas publicadas: el matching solo tiene sentido mientras se puede postular.
4. Los enlaces usan `aria-label` con el título de la oferta («Postulantes de <título>»), igual que «Editar», y miden 44 px de alto.
5. `e2e/em35-accesos-mis-ofertas.spec.ts`.

**Criterios:**
- Cada oferta que no es borrador enlaza a «Postulantes» con el número de postulaciones, y el enlace lleva a su página.
- Cada oferta publicada enlaza a «Candidatos», y el enlace lleva a su página.
- Un borrador no muestra ninguno de los dos enlaces.
- Se ve a 360 px sin scroll horizontal.

---

## E3 · Matching

### EM-16 · Extracción de texto del CV
**Área:** api · **Prioridad:** Debe · **Sprint:** 1 · **Depende de:** EM-17 (va justo antes en la cadena de IA) · **Toca:** `api/cv.py`, `api/app.py`

**Objetivo:** Al terminar, del PDF del estudiante sale texto limpio y utilizable, o un error claro si es una imagen escaneada.

**Historia:** Como sistema, quiero el texto del CV, para incluir la experiencia del estudiante en su embedding.

**Incluye:** `cv.extraer_texto(bytes)` con pypdf (limpieza básica y truncado) y `POST /api/cv/procesar`, que descarga el CV de Storage, guarda `cv_texto` y `embedding_estado`, y regenera el embedding con `regenerar_estudiante(id)` de EM-17.

**Cómo hacerlo:**
1. `cv.py`: `extraer_texto(pdf_bytes)` con `pypdf.PdfReader(io.BytesIO(pdf_bytes))`. Une el texto de las páginas, normaliza los espacios y lo trunca a 20 000 caracteres. Si quedan menos de 100 caracteres, lanza `CvSinTexto`.
2. `POST /api/cv/procesar` con `@requiere_usuario("estudiante")`: lee el `cv_path` del estudiante, descarga el PDF con `supabase.storage.from_("cvs").download(cv_path)`, extrae el texto y guarda `cv_texto`.
3. Si ocurre `CvSinTexto`, borra `cv_texto`, rehaz el vector solo con el perfil y responde 422 con el mensaje del contrato (EM-38: antes quedaba en `'error'` y el estudiante perdía sus recomendaciones).
4. Termina llamando a `regenerar_estudiante(id)` (EM-17), que deja `embedding_estado = 'listo'`.
5. Fixtures: `api/tests/fixtures/cv_texto.pdf` (genéralo con texto ficticio) y `cv_imagen.pdf` (solo una imagen).
6. Tests: `extraer_texto` con los dos PDF, el endpoint con Supabase simulado y el 403 cuando llama una organización.

**Criterios:**
- Dado un PDF con texto, entonces `cv_texto` no queda vacío y el estado pasa a `listo`.
- Dado un PDF escaneado (menos de 100 caracteres extraídos), entonces responde 422 y el estado pasa a `error`.
- Dado un usuario que no es estudiante, entonces responde 403.
- Hay tests con dos PDF en `api/tests/fixtures/`: uno con texto y otro que sea una imagen.

### EM-17 · Embeddings de estudiantes y ofertas
**Área:** api · **Prioridad:** Debe · **Sprint:** 1 · **Depende de:** EM-3, EM-5 · **Toca:** `api/ia.py`, `api/app.py`

**Objetivo:** Al terminar, cada estudiante y cada oferta tienen un vector actualizado, generado con el modelo correcto y sin datos personales.

**Historia:** Como sistema, quiero un vector por estudiante y por oferta, para medir su afinidad semántica.

**Incluye:** las funciones que arman el texto ([arquitectura §8.1](arquitectura.md#81-qué-texto-se-vectoriza)), `POST /api/embeddings/estudiante`, `POST /api/embeddings/ofertas/{id}`, guardar `embedding`, `embedding_modelo` y `embedding_estado`, borrar las explicaciones en caché afectadas y el comando `flask --app app regenerar-embeddings`.

**Cómo hacerlo:**
1. `ia.py`: `texto_estudiante(est)` y `texto_oferta(oferta)`, según [arquitectura §8.1](arquitectura.md#81-qué-texto-se-vectoriza). Solo reciben datos de `estudiantes` y `ofertas`, nunca de `perfiles`.
2. `regenerar_estudiante(id)` y `regenerar_oferta(id)`:
   - Arman el texto y llaman a `ia.embedding()`.
   - Guardan `embedding` (como lista de floats), `embedding_modelo` y `embedding_estado = 'listo'`.
   - Borran las filas de `explicaciones` afectadas.
   - Si OpenAI falla, guardan `embedding_estado = 'error'`.
3. `POST /api/embeddings/estudiante`, para estudiantes, y `POST /api/embeddings/ofertas/<id>`. En el segundo, la organización tiene que ser dueña (`organizacion_id == g.usuario["id"]`); si no, 403. Si la oferta no existe, 404.
4. El comando `@app.cli.command("regenerar-embeddings")` recorre todos los estudiantes y todas las ofertas publicadas.
5. Tests en modo fake: textos sin datos personales, el 403, el 404, el borrado de explicaciones y el comando sobre el seed.

**Criterios:**
- El texto que se vectoriza no incluye nombre, edad, género ni foto (hay un test).
- Dada una organización que no es dueña de la oferta, entonces responde 403.
- Después de regenerar, `embedding_modelo = EMBEDDING_MODEL` y desaparecen las explicaciones de ese estudiante o de esa oferta.
- `regenerar-embeddings` procesa todo el seed.
- Con `IA_MODO=fake` todo funciona sin clave de OpenAI.

### EM-18 · Filtros duros y puntaje
**Área:** api + bd · **Prioridad:** Debe · **Sprint:** 2 · **Depende de:** EM-16 (cadena de IA; usa los embeddings de EM-17) · **Toca:** `api/matching.py`, `api/app.py`, una migración nueva

**Objetivo:** Al terminar, el sistema ordena ofertas y candidatos por compatibilidad real, con reglas transparentes y probadas.

**Historia:** Como sistema, quiero calcular la compatibilidad entre estudiante y oferta, para ordenar las recomendaciones.

**Incluye:** una migración con las funciones RPC de similitud en los dos sentidos, `matching.pasa_filtros()` y `matching.puntuar()` como funciones puras ([arquitectura §8.2–8.3](arquitectura.md#82-capa-1-filtros-duros-matchingpasa_filtros)), y `GET /api/match/estudiante` y `GET /api/match/ofertas/{id}` con `explicacion: null`.
**No incluye:** la explicación (EM-19) ni las vistas (EM-20 y EM-21).

**Cómo hacerlo:**
1. `supabase migration new em18_similitud` con dos funciones:
   - `similitud_ofertas(p_estudiante uuid)`: devuelve `(oferta_id, similitud)` para las ofertas publicadas y vigentes que tienen embedding, calculando `1 - (o.embedding <=> e.embedding)`.
   - `similitud_estudiantes(p_oferta uuid)`: lo mismo para los estudiantes visibles que tienen embedding.
2. `matching.py`, con funciones puras: `pasa_filtros(est, oferta)`, `cercania(est, oferta)`, `faltantes(est, oferta)` y `puntuar(est, oferta, similitud)`, que devuelve `(puntaje, desglose)` usando los pesos y la calibración de `config.py`.
3. `GET /api/match/estudiante`: lee al estudiante, llama a la RPC, trae los datos de las ofertas candidatas en una sola consulta (`in_`), filtra, puntúa, ordena y corta en `limite`. Responde con `explicacion: null`.
4. `GET /api/match/ofertas/<id>`: el mismo proceso al revés, después de verificar que la organización es dueña de la oferta.
5. Tests sin base de datos: un caso por criterio con diccionarios de ejemplo, y `math.isclose(sum(PESOS.values()), 1)`.
6. Genera los embeddings del seed (`flask --app app regenerar-embeddings`, en modo fake) y prueba los dos endpoints contra Supabase local. La medición con IA real y la calibración de `SIM_MIN` y `SIM_MAX` son de EM-32.

**Criterios:**
- Dado un estudiante que solo acepta remoto, entonces una oferta presencial no aparece.
- Sin bloques en común, o con `horas_semana > horas_disponibles`, la oferta se descarta.
- Si el ciclo es menor que el mínimo, o la carrera no está aceptada, la oferta se descarta.
- Una oferta presencial o híbrida de otro departamento se descarta. La cercanía vale 1 si la oferta es remota o del mismo distrito, 0.7 si es de la misma provincia y 0.4 si es del mismo departamento.
- El puntaje va de 0 a 100, los resultados se ordenan de mayor a menor y cada uno trae el desglose de 4 componentes.
- Los pesos están en `config.py` y un test verifica que suman 1.
- En candidatos: solo aparecen estudiantes con `visible_para_organizaciones = true`, y la organización tiene que ser dueña de la oferta (si no, 403).
- Todos los casos anteriores son tests unitarios que corren sin base de datos ni red.

### EM-19 · Explicación con LLM
**Área:** api · **Prioridad:** Debe · **Sprint:** 2 · **Depende de:** EM-18 (integra la explicación en sus endpoints) · **Toca:** `api/ia.py`, `api/prompts/`

**Objetivo:** Al terminar, cada recomendación del top 5 trae 2 o 3 líneas, fieles a los datos, que explican por qué encaja.

**Historia:** Como estudiante u organización, quiero leer por qué una oferta o un candidato encaja, para confiar en la recomendación.

**Incluye:** `ia.explicar(datos_estructurados)`, un prompt versionado en `api/prompts/explicacion.txt`, el uso de la caché en `explicaciones` y la explicación solo para el top 5.

**Cómo hacerlo:**
1. `api/prompts/explicacion.txt`: en español y en tercera persona neutra (la misma explicación la leen el estudiante y la organización, porque la caché es una por par), 2 o 3 oraciones que usan **solo** los datos dados (habilidades que coinciden, las que faltan, horario y modalidad), sin inventar nada.
2. `ia.explicar(datos)` arma el prompt con datos estructurados (nunca el CV completo) y llama a `LLM_MODEL` con temperatura baja y `timeout=10`.
3. Caché: antes de llamar, busca la explicación en `explicaciones` (`estudiante_id`, `oferta_id`). Después de llamar, guarda el resultado.
4. En los endpoints de EM-18, explica solo el top 5. Cualquier excepción o timeout se convierte en `explicacion: None` y queda registrado en el log.
5. Tests en modo fake: un contador de llamadas para verificar la caché, y una excepción simulada para el caso de timeout.
6. En el PR, pega 10 explicaciones reales (con `IA_MODO=real` en local) y revisa que ninguna invente datos.

**Criterios:**
- Solo el top 5 trae explicación; el resto trae `null`.
- Una segunda consulta igual no vuelve a llamar al LLM (hay un test con contador en modo fake).
- La explicación nombra las habilidades que coinciden y las que faltan, y no inventa datos. En el PR se revisan a mano 10 ejemplos.
- Si el LLM falla o tarda más de 10 s, la respuesta llega sin explicación y nunca con un error 500.

### EM-20 · Vista "Ofertas recomendadas"
**Área:** web · **Prioridad:** Debe · **Sprint:** 2 · **Depende de:** EM-3 (mocks), EM-4 · **Toca:** `web/src/app/estudiante/recomendaciones/`

**Objetivo:** Al terminar, el estudiante ve de un vistazo qué ofertas le convienen y por qué.

**Historia:** Como estudiante, quiero ver mis ofertas recomendadas y por qué encajan, para postular con criterio.

**Incluye:** tarjetas con el puntaje, el desglose visual (4 barras), la explicación, las habilidades faltantes y un enlace al detalle.

**Cómo hacerlo:**
1. `/estudiante/recomendaciones`: si su `embedding_estado` no es `listo`, muestra `EstadoVacio` con "Completa tu perfil para ver recomendaciones" y un enlace al perfil.
2. Llama a `api.recomendaciones(20)`. Mientras carga, muestra tarjetas esqueleto.
3. Cada `TarjetaOferta` lleva su puntaje:
   - El anillo en `--match`, con `aria-label="Compatibilidad 82 de 100"`.
   - Las 4 barras del desglose.
   - La explicación, si existe.
   - Chips de "Te falta…".
   - Los botones "Ver detalle" y "Postular".
4. Si la API falla, muestra un mensaje con "Reintentar". Con un 409 (oferta vencida o sin vector) muestra el motivo y "Ver mis ofertas", porque reintentar no cambia nada (EM-38).
5. `e2e/em20-recomendaciones.spec.ts` con `simularApi`: la lista ordenada, una explicación `null` y el perfil incompleto.

**Criterios:**
- Con mocks, la lista aparece ordenada por puntaje.
- Si `explicacion` es `null`, la tarjeta se ve completa, sin huecos.
- Si el perfil está incompleto (sin embedding), se muestra "Completa tu perfil para ver recomendaciones" con un enlace al perfil.
- Una columna a 360 px.

### EM-21 · Vista "Candidatos sugeridos"
**Área:** web · **Prioridad:** Debe · **Sprint:** 2 · **Depende de:** EM-3 (mocks), EM-4 · **Toca:** `web/src/app/organizacion/ofertas/[id]/candidatos/`

**Objetivo:** Al terminar, la organización ve a los candidatos más compatibles con su oferta, sin exponer datos que no le corresponden.

**Historia:** Como organización, quiero ver los candidatos que mejor encajan con mi oferta, para invitarlos o priorizarlos.

**Incluye:** una lista con nombre, carrera, ciclo, habilidades, puntaje, explicación y la marca "Postuló".

**Cómo hacerlo:**
1. `/organizacion/ofertas/[id]/candidatos`: en el servidor, verifica que la oferta sea suya. Si no, `notFound()`.
2. Llama a `api.candidatos(id, 20)` y muestra una tarjeta por candidato con nombre, carrera, ciclo, habilidades (con las que coinciden resaltadas), puntaje, explicación y la marca "Postuló".
3. No muestres el CV ni el correo. Si el candidato postuló, enlaza a la página de postulaciones (EM-23).
4. `e2e/em21-candidatos.spec.ts` con `simularApi`, más el intento de acceso desde otra organización.

**Criterios:**
- Si la organización no es dueña de la oferta, no puede ver la página (403 o 404).
- Un candidato que no postuló no muestra su CV ni datos de contacto.
- Se puede usar a 360 px.

### EM-32 · Activar la IA real y medir el matching
**Área:** api + plataforma · **Prioridad:** Debe · **Sprint:** 2 · **Depende de:** EM-8, EM-19 (cierra la cadena de IA) · **Toca:** `api/evaluar.py`, `api/config.py`, `supabase/seed.sql` (solo trampas semánticas, si hacen falta), `api/ia.py` (solo los textos, si hace falta), variables de Vercel

**Objetivo:** Al terminar, la app desplegada usa la IA real (embeddings y explicaciones de OpenAI) y sabemos con un número qué tan bien acierta el matching y cuánto aporta la IA frente a no usarla.

**Historia:** Como equipo, queremos encender la IA real y medir su acierto, para demostrar en la demo que el matching funciona (objetivo O3).

**Incluye:** el script `api/evaluar.py`, la calibración de `SIM_MIN` y `SIM_MAX`, la clave de OpenAI con límite de gasto en Vercel, `IA_MODO=real`, `LLM_MODEL`, `NEXT_PUBLIC_USE_MOCKS=false` y los embeddings del entorno remoto.
**No incluye:** cambios en la lógica del matching (EM-18) ni en el prompt (EM-19), salvo la calibración y los nombres del catálogo en los textos (paso 4).

**Cómo hacerlo:**
1. El LT crea una clave de OpenAI con límite de gasto (por ejemplo, US$ 5) y la carga en Vercel (Production y Preview) como *sensitive*, junto con `IA_MODO=real` y `LLM_MODEL`. Para trabajar en local, quien tome el ticket recibe una clave de desarrollo aparte ([arquitectura §6.3](arquitectura.md#63-secretos)).
2. `api/evaluar.py`: para cada par de `api/tests/evaluacion.json` (EM-8), corre el matching contra Supabase local con el seed y cuenta si la oferta correcta queda en el top 3 y si queda primera. Si empata en el primer puesto, no cuenta como primera. Al final imprime "k de 10 en top 3 · j de 10 en primer lugar".
3. **Línea base sin IA:** con `IA_MODO=fake`, ejecuta `flask --app app regenerar-embeddings` y `python evaluar.py`. Los embeddings fake son al azar, así que solo cuentan los filtros y el puntaje estructurado. Si la línea base ya da 10 de 10 en primer lugar, el set no puede medir la IA. En ese caso, agrega al seed 2 o 3 **trampas semánticas**: ofertas con la misma carrera, ubicación, modalidad, horario y habilidades obligatorias que la oferta correcta de un par, pero de otro tema. Por ejemplo, para el estudiante de análisis de datos, una oferta de soporte técnico para Sistemas, remota y en sus mismas tardes. Los tests de EM-8 deben seguir en verde.
4. Con `IA_MODO=real` en local, regenera los embeddings y vuelve a ejecutar `python evaluar.py`. Si todos los puntajes salen parecidos, ajusta `SIM_MIN` y `SIM_MAX` en `config.py` y vuelve a medir. Si aun así no llega a k ≥ 8, prueba usar en `texto_estudiante` y `texto_oferta` (`api/ia.py`) los nombres del catálogo en vez de los slugs ("Power BI" en vez de `power-bi`): regenera los embeddings, mide de nuevo y deja el cambio solo si mejora.
5. En Vercel, cambia `NEXT_PUBLIC_USE_MOCKS` a `false`. El LT genera los embeddings del remoto ejecutando el comando con las variables del remoto.
6. Prueba en el preview el flujo completo: perfil → recomendaciones con explicación.
7. Anota en el PR los dos resultados (línea base e IA real), el costo de OpenAI hasta ese momento y los valores de calibración. En la demo se presentan ambos números.

**Criterios:**
- Con IA real, `python evaluar.py` da k ≥ 8 en top 3 (objetivo O3). Si no se llega, el PR explica por qué y qué se ajustó.
- La línea base (`IA_MODO=fake`) no llega a 10 de 10 en primer lugar, y la IA real la supera en primer lugar. Así se demuestra que la IA aporta.
- En el preview, un estudiante con el perfil completo ve recomendaciones reales con explicación, sin mocks.
- La clave de OpenAI solo existe en Vercel (como *sensitive*) y tiene límite de gasto. No aparece en el repo ni en el JavaScript del navegador.
- El costo total de OpenAI hasta aquí es menor a US$ 5 (objetivo O5).

---

## E4 · Postulaciones

### EM-22 · Postular a una oferta
**Área:** web · **Prioridad:** Debe · **Sprint:** 2 · **Depende de:** EM-14 (conecta su botón "Postular") · **Toca:** `web/src/app/(publico)/ofertas/[id]/`, `web/src/app/estudiante/postulaciones/`

**Objetivo:** Al terminar, postular toma un solo toque y el estudiante siempre sabe en qué estado está cada postulación.

**Historia:** Como estudiante, quiero postular y seguir el estado de mis postulaciones, para saber en qué va cada una.

**Incluye:** la acción "Postular" con confirmación y la página `/estudiante/postulaciones` con el estado de cada una.

**Cómo hacerlo:**
1. Conecta el botón "Postular" del detalle (EM-14):
   - Sin CV subido: muestra el aviso con un enlace para subirlo.
   - Si ya postuló: "Ya postulaste", deshabilitado.
   - Si no: un diálogo de confirmación y un `insert` en `postulaciones` con estado `enviada`.
2. El `unique` de la base de datos es la última barrera: si el `insert` falla por duplicado, muestra "Ya postulaste".
3. Revisa que la política de EM-2 también exija que la fecha límite no haya pasado. Si no lo hace, corrígelo en una migración de este ticket. (EM-38 la compara con la fecha de Lima, `hoy_en_lima()`, en vez de `current_date`, que va en UTC.)
4. `/estudiante/postulaciones`: el título de la oferta, la organización, la fecha y el chip de estado con los colores de [diseno.md §2](diseno.md).
5. `e2e/em22-postular.spec.ts`.

**Criterios:**
- No se puede postular dos veces a la misma oferta: el botón muestra "Ya postulaste".
- No se puede postular a una oferta cerrada o vencida.
- Sin un CV subido, se muestra "Sube tu CV para postular" con un enlace.
- El estudiante ve el estado actualizado de cada postulación.

### EM-23 · Gestionar postulaciones
**Área:** web · **Prioridad:** Debe · **Sprint:** 2 · **Depende de:** EM-2, EM-4 · **Toca:** `web/src/app/organizacion/ofertas/[id]/postulaciones/`

**Objetivo:** Al terminar, la organización revisa a sus postulantes, ve su CV y responde siguiendo solo pasos válidos.

**Historia:** Como organización, quiero revisar y responder a los postulantes, para cubrir mis vacantes.

**Incluye:** la lista de postulantes, ver el CV (con una URL firmada de Storage) y cambiar el estado.

**Cómo hacerlo:**
1. `/organizacion/ofertas/[id]/postulaciones`: verifica que la oferta sea suya y lista a los postulantes (nombre, carrera, ciclo, fecha y estado).
2. "Ver CV" genera `createSignedUrl(cv_path, 60)` en el bucket `cvs`. La política de EM-2 solo lo permite si el estudiante postuló.
3. Los botones dependen del estado actual: `enviada` → "Pasar a revisión"; `en_revision` → "Aceptar" o "Rechazar". Los estados finales no tienen botones.
4. `e2e/em23-postulaciones.spec.ts`.

**Criterios:**
- Solo se ofrecen las transiciones válidas: `enviada → en_revision → aceptada | rechazada`.
- La organización solo ve las postulaciones de sus propias ofertas (RLS).
- La URL firmada del CV caduca (60 s como máximo).

---

## E5 · Plataforma

### EM-24 · PWA instalable
**Área:** web · **Prioridad:** Debe · **Sprint:** 2 · **Depende de:** EM-4 · **Toca:** `web/src/app/manifest.ts`, `web/public/`, `web/src/app/offline/`

**Objetivo:** Al terminar, EncajaMatch se instala como app en Android y en el escritorio, y sin conexión muestra una página propia.

**Historia:** Como usuario de móvil, quiero instalar EncajaMatch como app, para abrirla desde mi pantalla de inicio.

**Incluye:** el manifest (`theme_color` `#4338CA`), íconos de 192 y 512 px más uno *maskable*, exportados desde `docs/marca/icono-app.svg`, `sw.js` (precachea `/offline`, *network-first* en la navegación y nunca cachea `/api` ni Supabase), el registro del service worker y la página `/offline` ([arquitectura §9](arquitectura.md#9-pwa-y-responsive)).

**Cómo hacerlo:**
1. Exporta desde `docs/marca/icono-app.svg` los archivos `icon-192.png`, `icon-512.png` e `icon-maskable-512.png` a `web/public/icons/`. Revisa la zona segura del maskable en maskable.app.
2. `src/app/manifest.ts`: `name` y `short_name` "EncajaMatch", `start_url: "/"`, `display: "standalone"`, `background_color: "#F8FAFC"`, `theme_color: "#4338CA"` y los íconos (`purpose` "any" y "maskable").
3. `public/sw.js`:
   - En `install`, cachea `/offline`.
   - En `fetch`, si `request.mode === "navigate"`, intenta la red; si falla, responde con `/offline`.
   - **Cualquier otra petición pasa directo**, así que no se cachea nada de `/api` ni de Supabase.
4. Un componente cliente en el layout raíz registra `/sw.js`. Como solo maneja la navegación sin conexión, puede quedar registrado también en desarrollo.
5. `/offline`: el isotipo, "Sin conexión", "Revisa tu internet e inténtalo de nuevo" y un botón "Reintentar" (desde EM-38, un enlace con forma de botón a la misma URL, para conservar sus parámetros).
6. Pruébalo en el preview: en *DevTools → Application → Manifest* no debe haber errores, y debe aparecer el botón de instalar. En Playwright: `context.setOffline(true)`, navega y comprueba que se ve "Sin conexión".

**Criterios:**
- En producción, Chrome (Android y escritorio) ofrece instalar la app, y esta se abre en su propia ventana.
- Sin conexión, al navegar se muestra `/offline` en lugar del error del navegador (con Playwright: `context.setOffline(true)`).
- En DevTools → Application → Cache Storage no hay respuestas de `/api` ni de Supabase.

### EM-25 · Panel de administración
**Área:** web · **Prioridad:** Debería · **Sprint:** 2 · **Depende de:** EM-2, EM-4 · **Toca:** `web/src/app/admin/`

**Objetivo:** Al terminar, el admin verifica organizaciones y retira ofertas sin tocar la base de datos a mano.

**Historia:** Como admin, quiero verificar organizaciones y retirar ofertas inapropiadas, para mantener la confianza en la plataforma.

**Incluye:** la lista de organizaciones pendientes (verificar) y la lista de ofertas publicadas (despublicar).
**Si falta tiempo:** el admin verifica las organizaciones desde Supabase Studio durante la demo.

**Cómo hacerlo:**
1. `/admin`, protegido por `admin/layout.tsx` (solo el rol admin).
2. "Organizaciones pendientes": nombre, tipo, RUC y descripción, con un botón "Verificar" que llama a la RPC `admin_verificar_organizacion(id)` de EM-2.
3. "Ofertas publicadas": un buscador por título y el botón "Despublicar", con confirmación, que llama a la RPC `admin_despublicar_oferta(id)` de EM-2.
4. Si falta tiempo, el plan B es verificar desde Supabase Studio (*Table editor → organizaciones → verificada*).
5. `e2e/em25-admin.spec.ts`: un no-admin no puede entrar, una organización verificada ya puede publicar y una oferta despublicada desaparece del listado.

**Criterios:**
- Solo el rol admin puede entrar.
- Dada una organización verificada, entonces ya puede publicar ofertas (EM-13).
- Una oferta despublicada desaparece del listado y de las recomendaciones.

### EM-36 · Sesión en las páginas públicas
**Área:** web · **Prioridad:** Debe · **Sprint:** 3 · **Depende de:** EM-4 · **Toca:** `web/src/app/(publico)/layout.tsx`, `web/src/app/(auth)/acciones.ts`

**Objetivo:** Al terminar, quien tiene la sesión abierta no pierde su menú al entrar a una página pública, y nunca ve «Ingresar».

**Historia:** Como estudiante o admin, quiero seguir viendo mi menú cuando abro «Ofertas», para volver a mi panel o cerrar sesión sin escribir la URL.

**Incluye:** la cabecera de `(publico)/layout.tsx` (`/`, `/ofertas`, `/ofertas/[id]` y `/privacidad`) según la sesión.
**No incluye:** cambios en la navegación de las secciones privadas (EM-4) ni en el contenido de las páginas públicas.

**Cómo hacerlo:**
1. En `(publico)/layout.tsx`, lee la sesión con `usuarioActual()` dentro de un `<Suspense>` (Cache Components).
2. Sin sesión: la cabecera de siempre («Ofertas» e «Ingresar»).
3. Con sesión: el mismo menú de la app que usa `MarcoApp` (`NavegacionApp` con el rol: lateral desde `md` y barra inferior en móvil, con «Cerrar sesión»). El contenido deja el espacio del menú.
4. Al iniciar sesión, crear la cuenta o cerrarla, `revalidatePath("/", "layout")` antes del `redirect`: Next conserva montado el layout público y, sin esto, seguiría mostrando la sesión anterior.
5. `e2e/em36-sesion-paginas-publicas.spec.ts`.

**Criterios:**
- Dado un estudiante o un admin con sesión, cuando entra a `/ofertas`, entonces ve su menú con «Ofertas» marcado y puede volver a su inicio o cerrar sesión.
- Con la sesión abierta, ninguna página pública muestra «Ingresar».
- Sin sesión, las páginas públicas se ven como antes, con «Ingresar».
- A 360 px no hay scroll horizontal y la barra inferior no tapa el contenido.

### EM-37 · Landing nueva con cabecera según la sesión
**Área:** web · **Prioridad:** Debería · **Sprint:** 3 · **Depende de:** EM-36 · **Toca:** `web/src/app/(inicio)/page.tsx` (la landing sale de `(publico)`), `web/src/components/cabecera-publica.tsx`, `web/src/app/(publico)/layout.tsx`, `web/src/lib/auth.ts`, `web/src/components/control-de-rol.tsx`

**Objetivo:** Al terminar, la landing explica qué es EncajaMatch y para quién es, y quien tiene la sesión abierta la ve con una cabecera arriba («Mi panel» y «Cerrar sesión»), no dentro del menú de la app.

**Historia:** Como visitante, quiero entender en una pantalla qué ofrece EncajaMatch y ver ofertas reales, para decidir si creo una cuenta. Como usuario con sesión, quiero volver a mi panel desde la landing sin que se vea como una página de la app a medias.

**Incluye:** la landing (`/`) con su propia cabecera y pie, la cabecera pública compartida con `(publico)/layout.tsx` sin sesión, y `PANEL_DE_ROL` (adonde lleva «Mi panel»).
**No incluye:** cambios en `/ofertas`, `/ofertas/[id]` ni `/privacidad` con sesión (siguen con el menú de la app, EM-36) ni textos legales nuevos.

**Cómo hacerlo:**
1. Mover `(publico)/page.tsx` a `(inicio)/page.tsx`: la landing deja de usar el layout de `(publico)`.
2. `components/cabecera-publica.tsx`: logo y «Ofertas»; sin sesión, «Ingresar» y «Crear cuenta» (en móvil, «Crear cuenta» va en la portada); con sesión, «Mi panel» (`PANEL_DE_ROL`: el primer ítem del menú de cada rol) y «Cerrar sesión» (solo ícono en móvil). `(publico)/layout.tsx` la usa sin sesión.
3. La landing: portada con un ejemplo de recomendación (las piezas de `TarjetaOferta`: anillo y `DesgloseMatch`), las 3 ofertas vigentes más recientes de la BD, «Cómo funciona», «Para estudiantes» y «Para organizaciones», privacidad, un cierre con «Explorar ofertas» y el pie. Con sesión, la portada ofrece «Ir a mi panel» en vez de «Crear cuenta gratis».
4. `usuarioActual()` con `cache()` (la cabecera y la portada la piden en la misma petición). Los componentes que leen la sesión dentro de un `<Suspense>` hacen antes `await connection()`: Supabase mira la hora para ver si el token venció, y sin esto `npm run dev` avisaba de `Date.now()` en `/`. (EM-39 lo cambia por `"use cache: private"` y quita esos `connection()`.)
5. `e2e/em37-landing.spec.ts`. En `em36`, `/` sale de la prueba «con sesión», porque ya no usa el menú de la app.

**Criterios:**
- Sin sesión, la cabecera muestra «Ofertas», «Ingresar» y «Crear cuenta», y la landing lleva a las ofertas y al registro.
- Las ofertas recientes son ofertas vigentes de la BD y enlazan a su detalle.
- Con sesión, la landing muestra arriba «Mi panel» y «Cerrar sesión», sin el menú de la app ni «Ingresar».
- Desde una sección privada, el logo lleva a la landing y «Mi panel» devuelve al panel.
- «Cerrar sesión» en la landing la deja sin sesión, con «Ingresar».
- A 360 px la landing no tiene scroll horizontal, con o sin sesión.

### EM-38 · Correcciones de la revisión de punta a punta
**Área:** web + api + bd · **Prioridad:** Debe · **Sprint:** 3 · **Depende de:** EM-37 · **Toca:** `api/app.py`, una migración nueva, `web/src/app/(auth)/layout.tsx`, `web/src/lib/supabase/proxy.ts`, `web/src/app/(publico)/ofertas/**`, `web/src/app/estudiante/{perfil,cv}/**`, `web/src/app/organizacion/ofertas/**`, `web/src/app/offline/page.tsx`

**Objetivo:** Al terminar, quedan corregidos los errores que encontró la revisión de punta a punta de v1.1.0: un recorrido con Playwright por cada rol a 360 y 1280 px y una revisión del código de la web, la API y la BD.

**Historia:** Como usuario de EncajaMatch, quiero que la app no me muestre mensajes engañosos ni me bloquee en casos poco comunes, para confiar en lo que veo.

**Incluye:** los errores de la lista de abajo, cada uno con su test.
**No incluye:** funciones nuevas ni cambios de diseño. Tampoco el aviso de `Date.now()` que `npm run dev` muestra en las páginas privadas: no se ve en el build ni en producción (lo resuelve EM-39).

**Cómo hacerlo:**
1. **Fecha de Lima en la BD y en Flask.** La BD y Vercel corren en UTC. Con `current_date`, el último día de una oferta dejaba de aceptar postulaciones y de salir en las recomendaciones a las 19:00 de Lima, aunque la web la mostraba vigente. Migración `em38_fecha_lima_y_transiciones`: `hoy_en_lima()` en la política «postulaciones: postular» y en `similitud_ofertas`. En Flask, `hoy_en_lima()` (UTC−5 fijo: Perú no cambia de hora). En el formulario de ofertas, la fecha mínima también es la de Lima.
2. **Transiciones de una postulación en la BD.** Un trigger solo deja enviada → en_revision → aceptada | rechazada, lo mismo que ofrece la web (EM-23). Antes, la RLS dejaba a la organización poner cualquier estado.
3. **Perfil y CV con la página oculta (Activity).** Si el estudiante sube el CV desde el perfil y vuelve, el perfil creía que la fila no existía, y el insert chocaba (23505) en cada intento. Ahora, con 23505 se actualiza. Lo mismo en el CV.
4. **Completitud con solo el CV.** La barra daba por completos los datos obligatorios si existía la fila. Ahora los valida, y Flask responde 409 («Completa tu perfil») si falta la carrera.
5. **CV escaneado.** Ya no deja el vector en `error` (el estudiante veía «Completa tu perfil» con el perfil completo). Se descarta el texto del CV y el vector se rehace con el perfil.
6. **Flask:** un id que no es UUID responde 404, no 500. Una oferta vencida responde 409 con su propio motivo. La modalidad llega legible a la explicación («híbrida», no «hibrido»).
7. **Web:**
   - `/login` y `/registro` con sesión llevan al panel.
   - La redirección a `/login?volver=` conserva los parámetros.
   - «1 mes» en vez de «1 meses».
   - Sin sesión, una oferta vencida muestra «Postulaciones cerradas».
   - Una página del listado que ya no existe lleva a la primera.
   - La subvención tiene tope (`numeric(8,2)`) y su error se explica.
   - Candidatos con 409 no ofrece «Reintentar».
   - El mensaje al postular con 42501 menciona las dos causas (oferta cerrada o sin CV).
   - «Reintentar» sin conexión conserva la URL.
8. `e2e/em38-correcciones.spec.ts` y tests de pytest.

**Criterios:**
- Con la sesión abierta, /login y /registro llevan al panel.
- Sin sesión, una ruta privada con parámetros vuelve a ella completa después de ingresar.
- La duración de una oferta de un mes dice «1 mes».
- Sin sesión, una oferta vencida muestra «Postulaciones cerradas» en vez de «Postular».
- Un estudiante nuevo que sube el CV desde el perfil puede volver y guardar su perfil.
- Con solo el CV subido, la barra del perfil sigue pidiendo los datos obligatorios.
- Una página del listado que ya no existe lleva a la primera.
- Una subvención mayor que la que admite la BD se explica en el campo.
- Si los candidatos responden 409, se explica el motivo sin un «Reintentar» que no sirve.
- La base de datos no deja saltarse un paso en el estado de una postulación.
- «Reintentar» en la página sin conexión vuelve a pedir la misma URL, con sus parámetros.
- Flask: un id que no es UUID da 404; un estudiante sin carrera recibe 409; un CV escaneado no lo deja sin vector; «hoy» es la fecha de Lima; la explicación recibe la modalidad legible; una oferta vencida da 409 con su motivo.

### EM-39 · Navegación sin pestañeo y esqueleto de carga
**Área:** web · **Prioridad:** Debería · **Sprint:** 3 · **Depende de:** EM-36, EM-38 · **Toca:** `web/src/lib/auth.ts`, `web/src/lib/rol-visto.ts` (nuevo), `web/src/app/(publico)/layout.tsx`, `web/src/components/{navegacion-app,boton-cerrar-sesion,marco-app,control-de-rol}.tsx`, un `loading.tsx` en cada página de `estudiante/`, `organizacion/` y `admin/`, las páginas de perfil

**Objetivo:** Al terminar, pasar del panel a «Ofertas» no hace desaparecer el menú de la app, y al abrir una página privada se ve al instante un esqueleto de carga en vez de quedarse en la página anterior.

**Historia:** Como usuario con sesión, quiero que el menú no parpadee al moverme por la app y ver que mi clic hizo algo, para que se sienta como una app profesional.

**Incluye:** el fallback de `(publico)/layout.tsx`, `usuarioActual()` con `"use cache: private"`, un `loading.tsx` por página privada y el aviso de `Date.now()` de `npm run dev` en las páginas privadas.
**No incluye:** la recarga completa (F5) de `/ofertas` con sesión: ahí no hay un menú anterior y se ve un instante la cabecera pública. Tampoco esqueletos a la medida de cada página: todas usan el de `MarcoApp`.

**Cómo hacerlo:**
1. **El pestañeo.** En `/ofertas` el menú depende de la sesión y va dentro de un `<Suspense>` cuyo fallback era la cabecera pública. En las páginas privadas el rol viene del layout y el menú sale al instante; en `/ofertas` primero se veía la cabecera pública y después el menú. Medido con Playwright: en dev, 19 frames sin menú; en producción, 1 frame cuando la máquina va lenta, y más si se hace clic antes de que termine el prefetch.
2. `lib/rol-visto.ts`: el rol del último menú de la app que se mostró en la pestaña (lo guarda `NavegacionApp`). El fallback de `(publico)/layout.tsx` (`SegunRolVisto`) muestra ese menú y, si no hay ninguno, la cabecera pública. «Cerrar sesión» lo olvida. Solo decide lo que se ve un instante: lo que queda lo decide el servidor.
3. `usuarioActual()` con `"use cache: private"`: Supabase puede mirar la hora sin `connection()`, y lo que depende de la sesión entra en el App Shell que el navegador precarga. Solo devuelve `id` y `rol`: el nombre se edita en el perfil, y las páginas de perfil lo consultan aparte para no mostrar uno viejo. Se quitan los `connection()` que había para esto (EM-37).
4. **El esqueleto.** `exigirRol()` hace `connection()` (las páginas consultan Supabase después) y cada página privada tiene su `loading.tsx` con el esqueleto de `MarcoApp`. Va en la carpeta de cada página y no una vez por sección: al navegar entre páginas hermanas solo se vuelve a renderizar lo que está debajo del layout compartido. Así desaparece el aviso de `Date.now()` de `npm run dev` y el clic tiene respuesta al instante.
5. `e2e/em39-navegacion.spec.ts`. El esqueleto se mide con el build de producción (`next build && next start`): en dev dura lo que tarda el servidor local y la prueba no es estable.

**Criterios:**
- Al pasar del panel a «Ofertas», el menú de la app no desaparece en ningún momento.
- Después de cerrar sesión, «Ofertas» no muestra el menú de la app ni un instante.
- Al abrir otra página privada desde el menú, se ve el esqueleto de carga mientras llega (medido con el build de producción, ver «Cómo hacerlo»).
- `npm run dev` no avisa de `Date.now()` ni de datos sin caché en las páginas privadas.
