# EncajaMatch · Flujo de trabajo

Cómo pasa un ticket de Jira a producción. Aplica a todo el equipo, a las personas y a los agentes de IA por igual.

---

## 1. Herramientas (todo por CLI)

| CLI | Para qué |
|-----|----------|
| `claude` / `gemini` (agente de código) | Implementa el ticket. Lee [AGENTS.md](../AGENTS.md) y la sección del ticket en [backlog.md](backlog.md) |
| `supabase` | Base de datos local, migraciones y generación de tipos |
| `vercel` | Despliegues y variables de entorno. Lo usa solo el LT, porque en Hobby el proyecto de Vercel es solo suyo |
| `gh` | Crear PR, revisar el estado del CI y hacer checkout de PR |
| `acli` o Jira por MCP | Crear y mover tickets desde la terminal o desde el agente |
| `npx playwright` | Pruebas E2E de la web: `npx playwright test`, y `--ui` para depurar |

## 2. Git Flow

| Rama | Sale de | Entra a | Uso |
|------|---------|---------|-----|
| `main` | — | — | Producción. Cada merge despliega `vercel --prod` |
| `develop` | `main` | — | Integración. Preview estable |
| `feature/EM-<n>-<slug>` | `develop` | `develop` | **Una rama por ticket**. Ej.: `feature/EM-13-crear-oferta` |
| `release/<x.y>` | `develop` | `main` + `develop` | Una por sprint: `release/0.1` (jue 3 dic) y `release/1.0` (mié 9 → jue 10 dic). Solo admite correcciones. Se etiqueta como `v<x.y>.0` |
| `hotfix/EM-<n>-<slug>` | `main` | `main` + `develop` | Errores urgentes en producción |

- `main` y `develop` están **protegidas**: no se puede hacer push directo, el PR es obligatorio, el CI tiene que estar en verde y hace falta 1 aprobación (del LT).
  > El repo es **privado** y vive en la cuenta **personal** de GitHub del LT, no en una organización, porque Vercel Hobby no despliega repos privados de organizaciones. En un repo privado, la protección de ramas requiere GitHub Pro, que es gratis con el GitHub Student Developer Pack. Mientras no esté activo, se cumple como regla del equipo: nadie hace push a `main` ni a `develop`.
- Las features entran a `develop` con **squash merge** (un commit por ticket). Las ramas `release` y `hotfix` entran con un merge commit.
- Antes de abrir el PR: `git pull --rebase origin develop`.

## 3. Commits y títulos de PR

[Conventional Commits](https://www.conventionalcommits.org/es/) con la clave del ticket:

```
feat(EM-13): formulario de oferta por secciones
fix(EM-18): descartar ofertas sin bloques en común
test(EM-18): casos de filtros duros
docs(EM-3): contrato de /api/match
```

Tipos: `feat`, `fix`, `test`, `docs`, `refactor`, `chore`. Con la clave en la rama, el commit o el PR, Jira los enlaza solo (requiere la app *GitHub for Jira*, que se instala en EM-1).

## 4. Ciclo de un ticket

1. **Tomar el ticket:** en Jira → *En curso*. Revisa que cumpla la Definición de Listo (§6).
2. **Rama:** `git checkout develop && git pull && git checkout -b feature/EM-13-crear-oferta`
3. **Implementar con el agente:** dale la clave y la sección del ticket. Ejemplo: *"Implementa EM-13 según docs/backlog.md. Respeta AGENTS.md."*
4. **Verificar tú mismo:** los tests en verde (`cd web && npx playwright test` o `cd api && pytest`) y cada criterio revisado a 360 px y a 1280 px.
5. **PR hacia `develop`:** `gh pr create --base develop --fill`, mueve el ticket a *En revisión* y completa la plantilla (los criterios ✅/❌, las capturas si cambia el front y la sección *Uso de IA*).
6. El CI corre lint, pytest y Playwright. **El LT revisa** (§7). Vercel solo genera preview en los PR del LT, porque el plan gratuito no despliega commits de otros autores. Por eso, en los PR de front las capturas reemplazan al preview.
7. Corrige lo que haga falta. **El LT aprueba** → squash merge → ticket a *Finalizada*.

## 5. Plantilla de ticket (Jira)

```
Historia:      Como <rol>, quiero <acción>, para <beneficio>.
Incluye:       …
No incluye:    …  (y en qué ticket está)
Criterios:     Dado … cuando … entonces …   (verificables, uno por línea)
Depende de:    EM-x (idealmente solo tickets de Fundación)
Contrato:      tablas y endpoints que usa o expone
Toca:          carpetas o archivos esperados
```

Los tickets ya redactados están en [backlog.md](backlog.md). En Jira se copia cada sección tal cual, y el backlog en el repo es la fuente de verdad (SDD: la spec está versionada junto al código).

## 6. Definición de Listo y Definición de Hecho

**Listo (se puede empezar):** tiene historia, alcance y criterios. Sus dependencias ya están en `develop` o tienen mock. Está claro qué contrato toca.

**Hecho (DoD):**

- [ ] Se cumplen todos los criterios de aceptación y se verificaron en local (con capturas a 360 px y a 1280 px si cambia el front)
- [ ] api: un test de pytest por criterio. web: un test de Playwright por cada criterio que se ve en pantalla, en verde en `movil` (360 px) y en `escritorio` (1280 px)
- [ ] El CI está en verde (lint, typecheck, pytest y Playwright)
- [ ] Si hay migración: es propia del ticket y trae sus políticas RLS
- [ ] No hay secretos ni datos reales de personas
- [ ] El LT revisó y aprobó
- [ ] El ticket está en *Finalizada*

## 7. Revisión de PR

- El LT revisa cada PR con ayuda de IA y deja un comentario con ✅/❌ por cada criterio de aceptación, más los cambios que pide.
- **Solo el LT aprueba y hace merge**, él mismo o a través de su asistente de IA, que actúa con su cuenta. Los agentes de IA del resto del equipo nunca aprueban ni hacen merge.
- Los PR del propio LT no llevan aprobación, porque GitHub no deja aprobar un PR propio. Como dueño del repo, el LT hace el merge saltándose esa regla. El CI en verde sigue siendo obligatorio también para él.
- Para que tu PR pase a la primera: cumple la Definición de Hecho (§6), copia los criterios del ticket en la plantilla y no toques nada fuera del alcance.
- PR pequeños: idealmente menos de 400 líneas cambiadas (sin contar los archivos generados). El LT revisa en menos de 24 h, y en la semana de cierre, el mismo día.

## 8. Reglas para que los tickets sean independientes

1. **Contratos primero:** el esquema de la BD (EM-2) y el contrato de la API (EM-3) se terminan antes que lo demás. Después, el front y el back trabajan en paralelo contra el contrato.
2. **Mocks:** con `NEXT_PUBLIC_USE_MOCKS=true`, el front no espera a Flask. Con `IA_MODO=fake`, Flask no espera a OpenAI.
3. **Seed:** `supabase/seed.sql` trae datos de prueba, para que nadie dependa del formulario de otro.
4. **Una migración por ticket:** nadie edita la migración de otra persona. Las migraciones ya mergeadas no se tocan.
5. **¿Hay que cambiar el contrato?** Se abre un PR propio que actualiza `openapi.yaml` y los mocks. El LT lo aprueba antes que el código que lo usa.
6. **INVEST:** un ticket dura como máximo 2 días. Si depende de más de un ticket fuera de la Fundación, se divide.

## 9. Uso de IA: reglas del equipo

- **Un ticket a la vez:** al agente se le da la clave y la sección del ticket, nunca "haz el módulo de ofertas".
- **AGENTS.md es la memoria del equipo.** Si el agente comete el mismo error dos veces, se agrega una regla ahí (por PR).
- **Si no lo puedes explicar, no se sube.** Todo código generado se lee y se entiende antes de abrir el PR.
- **Sección "Uso de IA" en cada PR:** qué generó la IA, qué corregiste y qué decidiste tú. Es material para la presentación final.
- **Nunca** pegues en un prompt secretos, CV reales ni datos de personas.

## 10. Sprints y ceremonias

| Sprint | Fechas | Cierre |
|--------|--------|--------|
| **Sprint 1** | lun 30 nov – jue 3 dic | `release/0.1` → `main` (v0.1.0) |
| **Sprint 2** | vie 4 dic – jue 10 dic | Congelamiento el mié 9 a las 18:00 → `release/1.0` → `main` (v1.0.0) y demo el jue 10 |

Los objetivos y el plan día a día de cada sprint están en [backlog.md](backlog.md#plan-de-sprints).

- **Planificación** (30 min): lun 30 nov y vie 4 dic. Se eligen los tickets del sprint y se asignan.
- **Daily asíncrona** (todos los días, a una hora fija, en el chat del equipo): qué terminé, qué hago hoy y qué me bloquea.
- **Revisión y retro** (45 min): jue 3 y jue 10 dic. Se muestra el preview y se anota qué mejorar.
- **Un bloqueo de más de medio día se avisa al LT de inmediato.** Con sprints de una semana no hay margen para esperar.
