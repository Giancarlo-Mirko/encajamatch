# EncajaMatch

> **Prácticas y voluntariados que encajan contigo.**

EncajaMatch es una PWA donde las organizaciones (empresas y ONG) publican ofertas **estructuradas** de prácticas y voluntariado: perfil, actividades, horario y presencialidad. Los estudiantes registran su perfil y su CV, y un motor de matching con IA recomienda a cada uno las ofertas compatibles, y a cada organización los candidatos idóneos, **explicando por qué encajan**.

Grupo 11 · Curso de Desarrollo de Software con IA · Jira: `EM` · Del 30 nov al 10 dic de 2026

## Documentación

| Documento | Para qué leerlo |
|-----------|-----------------|
| [docs/vision.md](docs/vision.md) | Problema, objetivo, resultado esperado y alcance del MVP |
| [docs/arquitectura.md](docs/arquitectura.md) | Componentes, decisiones, carpetas, modelo de datos, seguridad, matching y despliegue |
| [docs/flujo-de-trabajo.md](docs/flujo-de-trabajo.md) | Git Flow, ciclo de un ticket, revisión de PR y Definición de Hecho |
| [docs/backlog.md](docs/backlog.md) | Los tickets con su alcance, criterios, prioridad y sprint |
| [docs/cambios-de-alcance.md](docs/cambios-de-alcance.md) | Qué cambió en el alcance, por qué y en qué PR |
| [docs/consentimientos.md](docs/consentimientos.md) | Textos de consentimiento y la política de privacidad que usa la web |
| [docs/diseno.md](docs/diseno.md) | Guía visual: colores, fuente, logo y patrones de pantalla |
| [AGENTS.md](AGENTS.md) | Reglas que siguen los agentes de IA en este repo |

**¿Eres nuevo en el equipo?** Sigue el [Primer día](#primer-día), lee `vision.md` y `flujo-de-trabajo.md` y, cuando tomes un ticket, su sección en el [backlog](docs/backlog.md).

## Stack

Next.js · Flask · Supabase (Postgres, Auth, Storage y pgvector) · OpenAI (embeddings + LLM) · Playwright · Vercel · Jira · GitHub

## Equipo

| Persona | Rol | GitHub |
|---------|-----|--------|
| **Giancarlo Mirko** | Líder técnico (LT): gestiona el proyecto, revisa y aprueba los PR, y también desarrolla | [Giancarlo-Mirko](https://github.com/Giancarlo-Mirko) |
| **Emir** | Desarrollo | [emiravendano](https://github.com/emiravendano) |
| **Lehidy** | Desarrollo | [LehidyDiaz](https://github.com/LehidyDiaz) |
| **Giancarlo Santos** | Desarrollo | _por definir_ |

> Hay dos Giancarlo en el equipo. En Jira, en GitHub y en los mensajes usamos siempre el apellido: **Giancarlo M.** (LT) y **Giancarlo S.**
>
> Los tickets se asignan en la planificación de cada sprint.

## Primer día

Sigue estos pasos en orden. Toman unos 30 minutos, y casi todo es esperar descargas.

### 1. Instala las herramientas

| Herramienta | Versión | Nota |
|-------------|---------|------|
| Git | La última | |
| Node.js | 24 (LTS) | |
| Python | 3.12 | Es la que usan Vercel y el CI. Otra 3.x reciente suele funcionar, pero si algo falla, usa 3.12 |
| Docker Desktop | La última | Necesita 8 GB de RAM o más. Sin Docker no hay base de datos local (ver [Si no puedes usar Docker](#si-no-puedes-usar-docker)) |
| Un agente de IA de terminal | Claude Code, Gemini CLI u otro | Lee `AGENTS.md` por su cuenta |

No hace falta instalar la CLI de Supabase: se usa con `npx supabase …`. Tampoco necesitas cuentas de Vercel, Supabase ni OpenAI.

### 2. Clona el repo y configura tu identidad

```bash
git clone https://github.com/Giancarlo-Mirko/encajamatch.git
cd encajamatch
git config user.name "Tu Nombre"
git config user.email "el-correo-de-tu-cuenta-de-github@ejemplo.com"
```

Usa el correo de tu cuenta de GitHub. Así tus commits salen a tu nombre.

### 3. Levanta la base de datos local

```bash
npx supabase start     # la primera vez descarga las imágenes: unos minutos
npx supabase status    # muestra API_URL, ANON_KEY y SERVICE_ROLE_KEY
```

Esto crea todas las tablas y carga los [usuarios de prueba](#usuarios-de-prueba).

### 4. Configura y levanta la web

```bash
cd web
cp .env.example .env.local    # en PowerShell: copy .env.example .env.local
```

En `web/.env.local`, pega en `NEXT_PUBLIC_SUPABASE_ANON_KEY` el valor de `ANON_KEY`, y deja `NEXT_PUBLIC_USE_MOCKS=true`.

```bash
npm install
npm run dev    # http://localhost:3000  ·  componentes compartidos: http://localhost:3000/patrones
```

### 5. Configura y levanta la API (solo si tu ticket toca `api/`)

```bash
cd api
python -m venv .venv
.venv\Scripts\activate          # macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env            # en PowerShell: copy .env.example .env
```

En `api/.env`, pega en `SUPABASE_SERVICE_ROLE_KEY` el valor de `SERVICE_ROLE_KEY`, y deja `IA_MODO=fake` (así no hay llamadas a OpenAI ni costo).

```bash
pytest                                # tests de la API
flask --app app run --port 5328       # http://127.0.0.1:5328/api/health
```

### 6. Comprueba que todo funciona

```bash
npx supabase test db                       # desde la raíz: pruebas de la base de datos
cd web && npx playwright install chromium  # solo la primera vez
npm run e2e                                # pruebas E2E en móvil y escritorio
```

Si todo pasa en verde, ya puedes trabajar.

### 7. Tu primer ticket

1. En Jira, toma el ticket que te asignaron y pásalo a **En curso**.
2. Crea tu rama desde `develop`:
   ```bash
   git switch develop && git pull
   git switch -c feature/EM-9-registro
   ```
3. Pídele a tu agente: *"Implementa EM-9 según docs/backlog.md y respeta AGENTS.md"*. Lee y entiende todo lo que genera antes de subirlo.
4. Antes del PR, todo en verde: `npm run lint`, `npx tsc --noEmit` y `npm run e2e` (o `pytest` si tocaste la API).
5. Abre el PR **hacia `develop`**, con `gh pr create --base develop` o desde la web de GitHub. Completa la plantilla y pasa el ticket a **En revisión**.
6. El CI corre todas las pruebas. Si cambiaste el front, agrega capturas a 360 px y a 1280 px: Vercel no genera preview de los PR del equipo porque usamos el plan gratuito. El LT revisa y hace el merge.

> **Nunca hagas push directo a `develop` ni a `main`.** Todo entra por PR. Los detalles están en [flujo-de-trabajo.md](docs/flujo-de-trabajo.md).

### Si no puedes usar Docker

- Con poca RAM, levanta solo lo necesario: `npx supabase start -x studio,imgproxy,mailpit,edge-runtime,logflare,vector,realtime,postgres-meta,supavisor`.
- Si aun así no arranca, avísale al LT. Puedes avanzar la parte visual con `NEXT_PUBLIC_USE_MOCKS=true`, y el CI corre las pruebas con Supabase en cada PR.

### Usuarios de prueba

Solo existen en la base local, y todos usan la contraseña `Prueba123!`:

| Correo | Rol |
|--------|-----|
| `admin@encajamatch.test` | Admin |
| `ong.educa@encajamatch.test` | Organización verificada (ONG, Arequipa; proyectos aliados en Piura y Cusco) |
| `empresa.datos@encajamatch.test` | Organización verificada (empresa, Lima y Cusco; proyectos en otras regiones) |
| `asociacion.verde@encajamatch.test` | Organización sin verificar |
| `estudiante1@encajamatch.test` | Estudiante de Sistemas, Lima, remoto o híbrido |
| `estudiante2@encajamatch.test` | Estudiante de Psicología, Arequipa |
| `estudiante3@encajamatch.test` | Estudiante de Administración, Cusco |
| `estudiante4@encajamatch.test` | Estudiante de Sistemas, Lima, remoto |
| `estudiante5@encajamatch.test` | Estudiante de Psicología, Arequipa |
| `estudiante6@encajamatch.test` | Estudiante de Administración, Lima, híbrido |
| `estudiante7@encajamatch.test` | Estudiante de Ingeniería Industrial, La Libertad |
| `estudiante8@encajamatch.test` | Estudiante de Diseño Gráfico, Lima, remoto |
| `estudiante9@encajamatch.test` | Estudiante de Ingeniería Ambiental, Cusco |
| `estudiante10@encajamatch.test` | Estudiante de Enfermería, Piura |
| `estudiante11@encajamatch.test` | Estudiante de Ciencias de la Comunicación, La Libertad, remoto |
| `estudiante12@encajamatch.test` | Estudiante de Contabilidad, Lima, híbrido |
| `estudiante13@encajamatch.test` | Estudiante de Ingeniería Agronómica, Arequipa |
| `estudiante14@encajamatch.test` | Estudiante de Ingeniería Civil, Lima |
| `estudiante15@encajamatch.test` | Estudiante de Economía, Lima, remoto |
| `estudiante16@encajamatch.test` | Estudiante de Educación Primaria, La Libertad, híbrido |
| `estudiante17@encajamatch.test` | Estudiante de Derecho, Cusco |
| `estudiante18@encajamatch.test` | Estudiante de Marketing, Piura, remoto |
| `estudiante19@encajamatch.test` | Estudiante de Biología, Arequipa |
| `estudiante20@encajamatch.test` | Estudiante de Ingeniería de Software, Piura, híbrido; sin ofertas compatibles a propósito para probar el estado vacío |

Los perfiles, CV, organizaciones y ofertas son ficticios y solo se cargan en la base de datos local. El seed añade ofertas distractoras para que cada estudiante de `api/tests/evaluacion.json` tenga al menos cuatro candidatas tras aplicar los filtros duros de matching; las tres trampas también pasan esos filtros, pero tienen menor solape de horario y habilidades obligatorias ausentes. `estudiante20` queda sin candidatas intencionalmente para probar el estado vacío.

## Uso de IA en el proyecto

- **En el producto:** embeddings (similitud entre el CV y la oferta) y un LLM que redacta la explicación del match.
- **En el desarrollo:** agentes de código en la terminal que implementan cada ticket según `AGENTS.md`, y revisión de cada PR asistida por IA. **El merge siempre lo aprueba el LT.**
- **Trazabilidad:** cada PR incluye la sección *Uso de IA* (qué generó la IA, qué corregimos y qué decidimos nosotros).
