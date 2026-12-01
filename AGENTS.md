# AGENTS.md

Reglas para cualquier agente de IA (Claude Code, Gemini CLI, Codex…) que trabaje en este repo. Léelas antes de cada tarea.

## Proyecto

**EncajaMatch**: una PWA de prácticas y voluntariados con matching por IA. Clave de Jira: `EM`.

- Qué y para qué: `docs/vision.md`
- Cómo está construido: `docs/arquitectura.md` (fuente de verdad técnica)
- Tickets con alcance y criterios: `docs/backlog.md`
- Contrato de Flask: `docs/api/openapi.yaml`

## Stack

- `web/`: Next.js (App Router, TypeScript), Tailwind, shadcn/ui, `@supabase/ssr`, Playwright (E2E)
- `api/`: Flask (Python 3.12), pypdf, openai, supabase-py, pytest
- `supabase/`: migraciones SQL y `seed.sql`
- Despliegue: Vercel (web y api en un mismo proyecto)

## Cómo trabajar un ticket

1. Te darán una clave `EM-<n>`. Lee su sección en `docs/backlog.md`. **Ese es todo el alcance**: no toques nada fuera de él.
2. Si para cumplirlo tienes que cambiar `openapi.yaml`, una migración ya mergeada o el código de otro ticket, **detente y avisa**. No lo hagas.
3. Cada criterio de aceptación debe quedar cubierto por un test: pytest en `api/`, y Playwright en `web/e2e/` (ver abajo).

## Reglas

- **Idioma:** el dominio va en español, sin tildes ni ñ (tablas, columnas, rutas y funciones del dominio: `oferta`, `postulacion`, `estudiante`). Los términos técnicos del framework siguen en inglés.
- **Base de datos:** snake_case. Cambios solo con `supabase migration new em<n>_<descripcion>`. Nunca edites una migración ya mergeada. Toda tabla nueva lleva RLS y sus políticas **en la misma migración**.
- **Secretos:** la service role key y `OPENAI_API_KEY` solo existen en `api/`. Ninguna variable `NEXT_PUBLIC_*` puede tener secretos. Nunca commitees `.env`.
- **web → datos:** el CRUD va directo a Supabase (lo protege la RLS). A Flask solo se le llama desde `web/src/lib/api.ts`. No crees rutas en `web/src/app/api/`.
- **Mobile-first:** todo debe verse y usarse bien a 360 px.
- **api → IA:** las llamadas a OpenAI van solo en `ia.py`. La lógica de matching son funciones puras en `matching.py`, testeables sin base de datos ni red. Los tests corren con `IA_MODO=fake`.
- **Dependencias:** no agregues ninguna sin justificarla en el PR.
- **Datos:** nunca uses datos reales de personas en el seed, los tests o los prompts.
- `web/src/types/supabase.ts` se genera; no se edita a mano.
- **Next.js 16 no es el que conoces.** Antes de escribir código en `web/`, lee `web/AGENTS.md` y la guía que aplica en `web/node_modules/next/dist/docs/`. Lo que más se olvida:
  - El archivo que antes era `middleware` ahora es `src/proxy.ts`.
  - Cache Components está activado: leer `cookies()`, la sesión o `usePathname()` solo se puede dentro de un `<Suspense>`. Si no, `npm run build` falla.
  - Al navegar, Next no desmonta la página: la oculta con `<Activity>` y conserva su DOM y su estado (hasta 3 rutas). Por eso:
    - Los ids salen de `useId()`, nunca fijos: un id como `"email"` quedaría repetido entre dos páginas.
    - Un formulario de alta se vacía después de guardar; si no, al volver muestra (y guarda sobre) lo anterior. Ejemplo: `organizacion/ofertas/formulario-oferta.tsx`.
    - Guía: `web/node_modules/next/dist/docs/01-app/02-guides/preserving-ui-state.md`.
- Para la sesión y los roles usa `src/lib/auth.ts` (`usuarioActual`, `exigirRol`). Las secciones privadas ya están protegidas por `MarcoApp`.
- Antes de crear un componente, revisa `src/components/` y la página `/patrones` (`npm run dev`).

## Pruebas E2E (Playwright)

- Un archivo por ticket: `web/e2e/em<n>-<slug>.spec.ts`. Cada criterio de aceptación que se ve en pantalla es un `test()`, y su nombre copia el criterio.
- Corren en dos proyectos: `movil` (360 × 740, táctil) y `escritorio` (1280 × 800). Si un test aplica solo a uno, usa `test.skip` y explica el motivo.
- Usa localizadores accesibles: `getByRole`, `getByLabel` y `getByText`. Nada de selectores CSS ni de `waitForTimeout`.
- Después de navegar dentro de la app (un clic en un enlace o un `router.push`), la página anterior sigue en el DOM, oculta. `getByRole` la ignora; `getByLabel` y `getByText` no. En esos casos usa `getByRole`, o agrega `.filter({ visible: true })`.
- Flask siempre va simulado con `simularApi(page)`, que intercepta `/api/**` con los ejemplos del contrato. Para probar un error, pásale la respuesta (por ejemplo `{ status: 422 }`). Supabase es el local con el seed. Usa también `iniciarSesion` y `sinScrollHorizontal` de `web/e2e/utils.ts`.
- Ningún test depende de otro: cada uno crea o usa sus propios datos.

## Comandos

```bash
supabase start && supabase db reset          # BD local + seed
supabase migration new em<n>_<desc>          # nueva migración
cd web && npm run tipos                       # tipos de la BD (requiere supabase start)

cd api && flask --app app run --port 5328    # API local
cd api && pytest                             # tests de la API
cd web && npm run dev                        # web local (http://localhost:3000)
cd web && npm run lint && npx tsc --noEmit   # lo mismo que corre el CI
cd web && npx playwright test                # E2E en movil y escritorio (requiere supabase start)
cd web && npx playwright test --ui           # modo interactivo para depurar
```

## Commits y PR

- Commits: `tipo(EM-<n>): descripción`. Los tipos son `feat`, `fix`, `test`, `docs`, `refactor` y `chore`.
- Rama: `feature/EM-<n>-<slug>` desde `develop`. El PR va hacia `develop` con la plantilla completa, incluida la sección **Uso de IA**.
