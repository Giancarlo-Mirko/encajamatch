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
| [docs/backlog.md](docs/backlog.md) | Los 25 tickets con su alcance, criterios, prioridad y sprint |
| [docs/consentimientos.md](docs/consentimientos.md) | Textos de consentimiento y la política de privacidad que usa la web |
| [docs/diseno.md](docs/diseno.md) | Guía visual: colores, fuente, logo y patrones de pantalla |
| [AGENTS.md](AGENTS.md) | Reglas que siguen los agentes de IA en este repo |

**¿Eres nuevo en el equipo?** Lee primero `vision.md`, después `flujo-de-trabajo.md` y, cuando tomes un ticket, su sección en el [backlog](docs/backlog.md).

## Stack

Next.js · Flask · Supabase (Postgres, Auth, Storage y pgvector) · OpenAI (embeddings + LLM) · Playwright · Vercel · Jira · GitHub

## Equipo

| Persona | Rol | GitHub |
|---------|-----|--------|
| **Giancarlo Mirko** | Líder técnico (LT): gestiona el proyecto, revisa y aprueba los PR, y también desarrolla | _por definir_ |
| **Emir** | Desarrollo | _por definir_ |
| **Lehidy** | Desarrollo | _por definir_ |
| **Giancarlo Santos** | Desarrollo | _por definir_ |

> Hay dos Giancarlo en el equipo. En Jira, en GitHub y en los mensajes usamos siempre el apellido: **Giancarlo M.** (LT) y **Giancarlo S.**
>
> Los tickets se asignan en la planificación de cada sprint.

## Desarrollo local

Funciona desde que EM-2, EM-4 y EM-5 están en `develop`. Requisitos: Node LTS, Python 3.12, Docker Desktop, Supabase CLI y Vercel CLI. En Windows, Supabase CLI se instala con Scoop: `scoop bucket add supabase https://github.com/supabase/scoop-bucket.git` y después `scoop install supabase`.

```bash
supabase start && supabase db reset                                     # base de datos local + seed
cd api && pip install -r requirements.txt && flask --app app run --port 5328
cd web && npm install && npm run dev                                    # http://localhost:3000
cd web && npx playwright test                                           # pruebas E2E en móvil y escritorio
```

El detalle está en [arquitectura §10.2](docs/arquitectura.md#102-desarrollo-local).

- **Sin instalar la CLI de Supabase:** usa `npx supabase start` en lugar de `supabase start`.
- **Si tu PC tiene poca RAM:** `npx supabase start -x studio,imgproxy,mailpit,edge-runtime,logflare,vector,realtime,postgres-meta,supavisor` levanta solo lo necesario.
- **Tests de la base de datos:** `npx supabase test db`.

**Usuarios de prueba** (solo en local; contraseña `Prueba123!`):

| Correo | Rol |
|--------|-----|
| `admin@encajamatch.test` | Admin |
| `ong.educa@encajamatch.test` | Organización verificada (ONG, Arequipa) |
| `empresa.datos@encajamatch.test` | Organización verificada (empresa, Lima y Cusco) |
| `asociacion.verde@encajamatch.test` | Organización sin verificar |
| `estudiante1@encajamatch.test` | Estudiante de Sistemas, Lima, remoto o híbrido |
| `estudiante2@encajamatch.test` | Estudiante de Psicología, Arequipa |
| `estudiante3@encajamatch.test` | Estudiante de Administración, Cusco |

## Uso de IA en el proyecto

- **En el producto:** embeddings (similitud entre el CV y la oferta) y un LLM que redacta la explicación del match.
- **En el desarrollo:** agentes de código en la terminal que implementan cada ticket según `AGENTS.md`, y revisión de cada PR asistida por IA. **El merge siempre lo aprueba el LT.**
- **Trazabilidad:** cada PR incluye la sección *Uso de IA* (qué generó la IA, qué corregimos y qué decidimos nosotros).
