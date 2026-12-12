# Contenido de exposición · EncajaMatch

> Actualizado el 12 dic 2026. Aquí juntamos **qué decir y qué mostrar** en la defensa (S6). La presentación final es [index.html](index.html), en esta misma carpeta; este documento es su fuente de contenido.
>
> Las cifras salen del repo, de GitHub y del CI. Antes de exponer, conviene actualizarlas.

---

## Parte 1 · Requisitos mínimos del repositorio

| # | Requisito | Estado | Evidencia principal |
|---|-----------|--------|---------------------|
| 1 | Harness: `AGENTS.md` propio | ✅ Cumple | [AGENTS.md](../AGENTS.md), [CLAUDE.md](../CLAUDE.md), `web/AGENTS.md` |
| 2 | Specs, Tasks y Log | ✅ Cumple | [docs/backlog.md](../docs/backlog.md) (Spec y Tasks), cada PR y [cambios-de-alcance.md](../docs/cambios-de-alcance.md) (Log) |
| 3 | Commits por unidad de trabajo | ✅ Cumple | Un commit por ticket en `develop`, con el formato `tipo(EM-n): …` |
| 4 | Tests automatizados que pasan | ✅ Cumple | pytest, pgTAP y Playwright en el CI, en verde |
| 5 | Una extensión propia (skill, subagente, MCP o hook) | 🟡 Elegida | Agente revisor de PR; falta agregarlo al repo |
| 6 | Declaración de uso de IA en el README | 🟡 Breve | [README.md](../README.md#uso-de-ia-en-el-proyecto) y la sección «Uso de IA» de cada PR |

### 1. Harness: `AGENTS.md`

**Qué tenemos**
- [AGENTS.md](../AGENTS.md): las reglas que siguen los agentes de IA en el repo.
  - **Cómo trabajar un ticket:** el alcance es solo su sección del backlog. Si hay que tocar el contrato o una migración ya mergeada, el agente se detiene y avisa.
  - **Reglas del dominio:** español sin tildes, RLS en la misma migración, secretos solo en `api/`, mobile-first a 360 px.
  - **Reglas de las pruebas:** un archivo E2E por ticket, un test por criterio y localizadores accesibles.
  - **Comandos y formato de commits.**
- [CLAUDE.md](../CLAUDE.md) importa `AGENTS.md`, y `web/AGENTS.md` agrega las reglas de Next.js 16.
- **La memoria del equipo evoluciona.** La regla es: «si el agente comete el mismo error dos veces, se agrega una regla» ([flujo-de-trabajo §9](../docs/flujo-de-trabajo.md#9-uso-de-ia-reglas-del-equipo)). Por ejemplo, las notas sobre `<Activity>` de Next 16 (los ids con `useId()` y vaciar los formularios de alta) entraron en el PR #21, después de errores reales.

**Mensaje clave:** el agente no improvisa. Recibe un ticket acotado y las reglas del repo, y lo que no puede decidir lo devuelve a una persona.

**Decisión:** no usamos Objective-Driven Development (ODD). Nuestro harness es `AGENTS.md` más la documentación de `docs/` como fuente de verdad, y así se presenta.

### 2. Specs, Tasks y Log

**Qué tenemos**

| Pieza | Dónde está |
|---------------|----------------|
| **Spec** | [docs/backlog.md](../docs/backlog.md): 33 tickets en 6 épicas, cada uno con Objetivo, Historia, Incluye / No incluye y Criterios de aceptación |
| **Tasks** | La sección «Cómo hacerlo» de cada ticket: pasos numerados con los archivos que toca |
| **Log** | Repartido entre la descripción de cada PR (criterios ✅/❌, cómo probarlo y la sección «Uso de IA») y [docs/cambios-de-alcance.md](../docs/cambios-de-alcance.md), con 17 cambios anotados (C-01 a C-17) |
| Copia para la gestión | Jira (clave `EM`), sincronizado con el backlog |

Jira está fuera del repo: el evaluador puede no tener acceso. Lo que cuenta es lo que está en el repo.

**Decisión:** nos quedamos con lo que hay. No se crea una carpeta `odd/tasks`, porque no usamos ODD; se presenta el ciclo de cada ticket con lo que ya está en el repo.

```mermaid
flowchart LR
  S[Spec<br/>backlog.md] --> T[Tasks<br/>«Cómo hacerlo»]
  T --> I[Implementación<br/>agente + AGENTS.md]
  I --> V[Verificación<br/>tests + CI]
  V --> L[Log<br/>PR + cambios de alcance]
  L -. cambio de alcance .-> S
```

### 3. Commits por unidad de trabajo

**Qué tenemos**
- **Una rama por ticket:** `feature/EM-<n>-<slug>`, desde `develop`.
- **`develop`:** 50 commits, uno por ticket o por sincronización, todos con el formato `tipo(EM-n): descripción (#PR)`. Por ejemplo:
  - `feat(EM-21): vista de candidatos sugeridos (#37)`
  - `fix(EM-9): el nombre y los apellidos solo aceptan letras (#29)`
- **Pull requests:** 52, de los cuales 51 están mergeados, con una plantilla que exige criterios, pruebas, cambios en la base de datos, «Uso de IA» y la Definición de Hecho.
- **Versiones:** 6 tags (`v0.1.0`, `v1.0.0`, `v1.0.1`, `v1.1.0`, `v1.1.1`, `v1.1.2`).
- **Cómo entra cada rama:** las features entran con squash; los `release` y los `hotfix`, con merge commit. Es una regla escrita en [flujo-de-trabajo §2](../docs/flujo-de-trabajo.md#2-git-flow).

```mermaid
gitGraph
  commit id: "EM-1 docs"
  branch develop
  checkout develop
  branch feature/EM-13
  commit id: "feat(EM-13)"
  checkout develop
  merge feature/EM-13 id: "squash #…"
  checkout main
  merge develop id: "release v1.0.0"
  branch hotfix/EM-39
  commit id: "fix"
  commit id: "test"
  checkout main
  merge hotfix/EM-39 id: "v1.1.2"
  checkout develop
  merge main id: "main → develop"
```

**Mensaje clave:** cada cambio en producción se puede seguir de punta a punta: ticket → rama → PR → CI → merge → tag → deploy.

### 4. Tests automatizados que pasan

| Capa | Herramienta | Cantidad | Qué cubre |
|------|-------------|----------|-----------|
| API | pytest | 49 funciones de test | Matching (funciones puras, sin red ni base de datos), endpoints e IA en modo `fake` |
| Base de datos | pgTAP | 2 archivos | Seguridad y RLS (EM-2), set de evaluación (EM-8) |
| Web | Playwright | 109 tests en 21 archivos, en **móvil (360 px) y escritorio (1280 px)** | Cada criterio de aceptación que se ve en pantalla |
| Estático | ESLint, `tsc`, Redocly | — | Lint, tipos y contrato OpenAPI |

- **Todo corre en el CI** ([.github/workflows/ci.yml](../.github/workflows/ci.yml)) en cada PR, con Supabase levantado desde cero: migraciones y seed.
- **Regla:** cada criterio de aceptación tiene su test, y el nombre del test copia el criterio.
- **Flask se simula** con los ejemplos del contrato `openapi.yaml`, y OpenAI con `IA_MODO=fake`. Las pruebas no gastan dinero ni dependen de la red.
- **Los tests atraparon errores reales:**
  - EM-32: con la IA real, `gpt-4o-mini` juntaba las 3 oraciones en un párrafo y la validación descartaba **todas** las explicaciones. Con la IA falsa no se veía; se corrigió y se agregó un test.
  - EM-39: el test de EM-33 («cambia el nombre y lo ve actualizado al volver») detectó una regresión de caché antes de llegar a producción.

**Qué mostrar:** una ejecución del CI en verde en GitHub Actions. En local, con todo en paralelo, a veces fallan por timeouts de Supabase.

### 5. Extensión propia

**Decisión: agente revisor de PR.** Falta agregarlo al repo antes de la defensa.

1. **Lee el ticket** en el backlog: alcance, «No incluye» y criterios.
2. **Revisa el PR:** el diff, el resultado del CI y que cada criterio tenga su test.
3. **Comprueba que no se desvíe del proyecto.** Una tarea aislada puede apartarse del conjunto, así que revisa contra:
   - las reglas de `AGENTS.md`;
   - el contrato `openapi.yaml`;
   - las migraciones ya mergeadas;
   - los secretos en `NEXT_PUBLIC_*`.
4. **Deja comentarios** en el PR con ✅/❌ por criterio y lo que hay que corregir.
5. **Recomienda aprobar o pedir cambios. Aprueba y hace merge una persona (el LT)**, como dice el README y la [revisión de PR](../docs/flujo-de-trabajo.md#7-revisión-de-pr).

Cómo se implementa:
- **Subagente** (`.claude/agents/`) con herramientas de solo lectura más `gh`: así no puede modificar el código que revisa.
- **No hace merge solo.** Así se cumple lo que declaramos y se muestra el control humano.

```mermaid
flowchart LR
  PR[PR abierto] --> A[Agente revisor]
  A --> T[Lee el ticket<br/>backlog.md]
  A --> C[Mira el CI<br/>y los tests]
  A --> R[Reglas<br/>AGENTS.md · contrato · migraciones]
  T & C & R --> K[Comentario en el PR<br/>✅/❌ por criterio]
  K --> H{LT decide}
  H -- aprueba --> M[Merge]
  H -- pide cambios --> D[Desarrollador corrige]
  D --> PR
```

**Se menciona, sin subirla:** la skill `nuevo-requisito`, que el LT usa fuera de este repo, en su configuración personal de Claude Code. Valida si un pedido nuevo ya está cubierto en el backlog, la visión y Jira; si no, propone dónde va y lo registra en el backlog, en `cambios-de-alcance.md` y en Jira.

### 6. Declaración de uso de IA

**Qué tenemos**
- **README** ([sección «Uso de IA en el proyecto»](../README.md#uso-de-ia-en-el-proyecto)):
  - **en el producto:** embeddings y un LLM para la explicación;
  - **en el desarrollo:** agentes que implementan cada ticket según `AGENTS.md`, y revisión asistida por IA;
  - **control:** el merge lo aprueba siempre el LT.
- **Cada PR** tiene la sección «Uso de IA»: qué generó la IA, qué corregimos y qué decidimos nosotros. Hay 52 PR con esa evidencia.
- **Reglas del equipo** ([flujo-de-trabajo §9](../docs/flujo-de-trabajo.md#9-uso-de-ia-reglas-del-equipo)): un ticket a la vez; «si no lo puedes explicar, no se sube»; nunca secretos ni datos reales en un prompt.

**Herramientas:** solo mencionamos las que usamos. En el desarrollo, Claude Code; en el producto, OpenAI.

**Propuesta: ampliar el README con**
- La herramienta de desarrollo: Claude Code, guiado por `AGENTS.md`.
- Los modelos del producto: `text-embedding-3-small` para los vectores y `gpt-4o-mini` para la explicación.
- Qué datos van a OpenAI: a los embeddings, el texto del CV y del perfil profesional, nunca el nombre ni el contacto; al LLM, solo los datos del match.
- Los controles: la IA solo recomienda, el texto no puede inventar, la explicación se valida y hay límites de gasto por clave.
- La medición de EM-32 y el costo real.

---

## Parte 2 · Recomendación: qué más destacar

Ordenado por impacto en la defensa.

### 1. El problema y la demo de los 3 flujos
- **Empezar por el problema** ([vision §1](../docs/vision.md#1-problema)): las ofertas llegan incompletas por WhatsApp y Facebook, los estudiantes postulan a ciegas y las organizaciones reciben perfiles que no encajan.
- **Demo en producción** (https://encajamatch.vercel.app) con las cuentas del seed:
  - **Estudiante:** perfil → CV → recomendaciones con su explicación → postular → seguir el estado.
  - **Organización:** publicar una oferta → candidatos sugeridos → gestionar postulaciones.
  - **Admin:** verificar organizaciones y despublicar ofertas.
- **Tener un video de respaldo** por si falla la red.

### 2. Matching explicable en 3 capas
La IA no decide sola. Lo que decide combina reglas transparentes con similitud semántica, y el puntaje siempre trae su desglose.

```mermaid
flowchart LR
  P[Perfil + CV] -->|pypdf extrae el texto| E1[Embedding<br/>text-embedding-3-small]
  O[Oferta] --> E2[Embedding]
  E1 & E2 --> SIM[Similitud<br/>pgvector]
  SIM --> F[1 · Filtros duros<br/>tipo, modalidad, horario, horas,<br/>ciclo, carrera, departamento]
  F --> S[2 · Puntaje 0–100<br/>50% similitud · 20% obligatorias<br/>15% horario · 15% cercanía]
  S --> X[3 · Explicación<br/>gpt-4o-mini, solo el top 5,<br/>guardada en caché]
```

- **Filtros duros:** descartan lo que no puede encajar.
- **Puntaje:** pesos definidos en un solo lugar, y un test verifica que suman 1.
- **Explicación:** el LLM recibe solo los datos del match, nunca el CV ni datos personales, y tiene prohibido inventar.

### 3. Medición con números reales (EM-32)
Es la diapositiva más fuerte: demuestra que la IA aporta algo medible.

| | Top 3 | Primer lugar |
|---|---|---|
| Línea base, sin IA real (con trampas semánticas) | 10 de 10 | 8 de 10 |
| IA real, sin calibrar | 10 de 10 | 9 de 10 (los puntajes se saturan en 100) |
| **IA real, calibrada** | **10 de 10** | **10 de 10** |

- **Objetivo O3:** pedía al menos 8 de 10 en el top 3.
- **Trampas semánticas:** ofertas iguales a la correcta en carrera, horario y habilidades, pero de otro tema. La IA real las separa: soporte técnico, 87 frente a 95 de la correcta; diseño de pantallas, 83 frente a 96.

### 4. Costo controlado
- **Objetivo O5:** menos de US$ 5 de IA en todo el proyecto.
- **Medido en EM-32:** menos de US$ 0,01. Hay que actualizar la cifra con el panel de OpenAI antes de exponer.
- **Cómo se logra:**
  - la explicación se genera una sola vez por par y solo para el top 5;
  - las pruebas usan IA falsa;
  - cada clave tiene un tope estricto (US$ 3 la de producción, US$ 2 la de desarrollo);
  - la explicación tiene un límite de espera de 10 s.

### 5. Privacidad y seguridad (Ley 29733)
- **Consentimiento explícito y política de privacidad** ([docs/consentimientos.md](../docs/consentimientos.md)). La visibilidad como candidato es opcional y viene desmarcada.
- **RLS en todas las tablas**, probada con pgTAP. La service role y la clave de OpenAI solo existen en la API.
- **El CV** se abre con una URL firmada que caduca en 60 s, y solo si el estudiante postuló.
- **Datos que decidimos no pedir:** el DNI se descartó (C-10) porque no se puede verificar con RENIEC, no sirve para el matching y sería un dato personal más.
- **El admin** se asigna solo por SQL, nunca desde el registro.

### 6. Qué hizo la IA y qué corregimos nosotros
La [visión](../docs/vision.md#3-resultado-esperado-qué-entregamos-el-jueves-10-de-diciembre) lo promete para la presentación final. Hay que armarlo con las secciones «Uso de IA» de los PR. Ejemplos:
- **EM-32:** la validación de la explicación fallaba con la IA real. Solo se vio al medir.
- **EM-38:** las fechas se calculaban en UTC y no en hora de Lima; una oferta podía cerrarse un día antes. Se corrigió en la base de datos.
- **EM-39:** el menú pestañeaba al ir a «Ofertas». Se midió cuadro por cuadro con Playwright: 19 cuadros sin menú antes, 0 después.
- **Next.js 16:** los agentes escribían código de versiones anteriores. Por eso `AGENTS.md` tiene reglas específicas.

### 7. Proceso trazable y gestión del alcance
- **Objetivo O4:** ticket de Jira → rama → PR revisado → CI → preview → merge → deploy.
- **Cambios de alcance:** 17 anotados, con su motivo y su PR. Ejemplos:
  - tickets nuevos que salieron al probar: EM-33 a EM-39;
  - un pedido descartado con argumentos: el DNI.
- **3 sprints:** Sprint 1, del 30 nov al 3 dic (v0.1.0); Sprint 2, del 4 al 10 dic (v1.0.0, demo); Sprint 3, de correcciones en producción con hotfix y tag (v1.0.1 a v1.1.2).

### 8. Decisiones de arquitectura (elegir 3 o 4)
Están en [arquitectura §3](../docs/arquitectura.md#3-decisiones), cada una con la alternativa descartada y el porqué.
- **D1:** el CRUD va directo a Supabase, protegido por RLS. Flask solo hace la IA, así que hay menos código.
- **D2:** la web y la API en un solo proyecto de Vercel, con el mismo dominio.
- **D5:** la similitud la calcula Postgres (pgvector); las reglas son funciones puras en Python, fáciles de probar.
- **D8 y D9:** solo se guarda en caché la explicación, y no hay índice vectorial, porque con cientos de filas no hace falta.

### 9. PWA y mobile-first
- Todo funciona a 360 px. Las pruebas corren en móvil y en escritorio.
- Se instala como app, en Android y en el escritorio, y tiene una página propia sin conexión.
- **Mostrarlo:** instalarla en un celular durante la demo.

### 10. Límites y siguientes pasos
- **Fuera del alcance a propósito** ([vision §5](../docs/vision.md#5-alcance-del-mvp)): chat, notificaciones push, varias personas por organización, login con Google y OCR de CV escaneados.
- **Límites conocidos:**
  - la clave de OpenAI de producción vence alrededor del 8 de enero;
  - al recargar `/ofertas` con la sesión abierta se ve un instante la cabecera pública;
  - una sola instancia de Supabase para desarrollo y demo (D11).
- **Si creciera:** índice vectorial (HNSW) con más de 10 000 ofertas, notificaciones y entrevistas.

### 11. Reparto del trabajo
- Preparar quién hizo cada ticket (los responsables están en Jira) y qué aprendió cada integrante.
- Es una pregunta probable en una defensa grupal.

### Cifras para una diapositiva de resumen

| | |
|---|---|
| Sprints | 3 (30 nov – 17 dic) |
| Tickets en el backlog | 33, en 6 épicas |
| Pull requests | 52 (51 mergeados) |
| Versiones en producción | 6 (`v0.1.0` → `v1.1.2`) |
| Cambios de alcance registrados | 17 |
| Tests | 49 pytest · 2 archivos pgTAP · 109 E2E × 2 dispositivos |
| Matching (top 3 / primer lugar) | 10 de 10 / 10 de 10 |
| Costo de IA medido (EM-32) | < US$ 0,01 (actualizar) |

### Preguntas probables y respuesta corta
- **¿Cómo evitan que la IA invente?** El LLM recibe solo datos estructurados del match, el prompt le prohíbe inventar y la respuesta se valida (2 o 3 oraciones). Si falla, el candidato se muestra sin texto.
- **¿Y si OpenAI se cae?** El listado sigue funcionando sin explicación. Los perfiles y las ofertas se guardan igual; su vector se recalcula al volver a guardarlos o con `flask regenerar-embeddings`.
- **¿Cómo se aseguran de que los agentes sigan las reglas?** Con `AGENTS.md`, tickets acotados, el CI obligatorio y la revisión del LT antes de cada merge.
- **¿Por qué OpenAI y no otro proveedor?** Por la decisión D4: un proveedor, una clave y un costo mínimo.
