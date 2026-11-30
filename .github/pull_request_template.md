## Ticket

EM-<n> · <enlace a Jira>

## Qué cambia

<!-- 2 o 3 líneas -->

## Criterios de aceptación

<!-- Copia aquí los criterios del ticket (docs/backlog.md) y marca cada uno -->

- [ ] Dado … cuando … entonces …

## Cómo probarlo

- Preview: <URL de Vercel, solo en los PR del LT; si no hay, "no aplica">
- Pasos:

## Capturas (solo si cambia el front)

<!-- Obligatorias si el PR cambia algo que se ve en pantalla: sin preview, es la forma de que el LT lo vea. -->

| 360 px | 1280 px |
|--------|---------|
|        |         |

## Base de datos

- [ ] No toca la base de datos
- [ ] Migración nueva con RLS: `supabase/migrations/…`

## Uso de IA

- **Qué generó la IA:**
- **Qué corregí o cambié yo:**
- **Qué decidí yo y por qué:**

## Checklist (DoD)

- [ ] Todos los criterios se cumplen y los verifiqué en local (a 360 px y a 1280 px si cambia el front)
- [ ] Un test por criterio: pytest (api) o Playwright (web), todos en verde
- [ ] CI en verde
- [ ] Sin secretos ni datos reales
- [ ] Sin cambios fuera del alcance del ticket
