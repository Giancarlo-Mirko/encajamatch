# EncajaMatch · Guía visual

Propuesta **A: Confianza**, elegida el 29 de noviembre de 2026. La aplica EM-4 (tema, fuente, favicon y patrones), y EM-24 la usa para los íconos de la PWA.

**Regla de oro:** nadie escribe colores, tamaños de letra ni radios a mano en los componentes. Se usan solo los tokens y las clases de esta guía.

---

## 1. Marca

<img src="marca/isotipo.svg" width="64" alt="Isotipo de EncajaMatch"> &nbsp; <img src="marca/icono-app.svg" width="64" alt="Ícono de la app">

- **Nombre:** EncajaMatch, en una sola palabra, con la E y la M en mayúscula.
- **Logotipo:** Inter 700. "Encaja" va en `#0F172A` y "Match" en `#4338CA`. En la app es texto, no una imagen.
- **Isotipo:** [`marca/isotipo.svg`](marca/isotipo.svg). Son dos piezas que se superponen, y la zona común es el encaje. Tamaño mínimo: 20 px. No se cambian sus colores, no se rota y no lleva sombras.
- **Ícono de la app:** [`marca/icono-app.svg`](marca/icono-app.svg). El fondo índigo llega hasta los bordes y el isotipo queda dentro de la zona segura, así que sirve como ícono *maskable*. EM-24 exporta de este archivo los PNG de 192 y 512 px.
- **Favicon:** EM-4 copia `isotipo.svg` a `web/src/app/icon.svg`, y Next.js lo usa como favicon automáticamente.
- **En la barra superior:** isotipo de 24 px + logotipo de 18 px.

## 2. Colores

| Token | Valor | Uso | Contraste |
|-------|-------|-----|-----------|
| `--primary` | `#4338CA` | Botones principales, enlaces y foco | Texto blanco 7,9:1 |
| `--primary-foreground` | `#FFFFFF` | Texto sobre `--primary` | — |
| `--match` | `#059669` | **Solo** anillo de puntaje y barras del desglose. Nunca para texto | Gráficos sobre blanco 3,8:1 |
| `--background` | `#F8FAFC` | Fondo de la app | — |
| `--card` | `#FFFFFF` | Tarjetas, formularios y barras de navegación | — |
| `--foreground` | `#0F172A` | Texto principal | 17:1 |
| `--muted-foreground` | `#475569` | Texto secundario | 7,6:1 sobre blanco |
| `--secondary` / `--secondary-foreground` | `#EEF2FF` / `#3730A3` | Chips (tipo, modalidad, horario) | Alto |
| `--border` | `#E2E8F0` | Bordes de tarjetas e inputs | — |

**Estados de postulación** (chip con texto blanco):

| Estado | Color | Contraste |
|--------|-------|-----------|
| `enviada` | Chip neutro: `--muted` (`#F1F5F9`) con texto `--muted-foreground` | Alto |
| `en_revision` | Aviso `#B45309` | 5,0:1 |
| `aceptada` | Éxito `#15803D` | 5,0:1 |
| `rechazada` | Error `#B91C1C` (`--destructive`) | 6,5:1 |

**El color nunca es la única señal:** cada estado lleva también su texto ("En revisión") y los errores llevan un ícono.

**Solo modo claro en el MVP.** No se define `.dark`.

## 3. Tipografía

Una sola fuente: **Inter**, cargada con `next/font/google`.

| Uso | Clases de Tailwind | Tamaño |
|-----|--------------------|--------|
| Título de página | `text-2xl md:text-3xl font-bold tracking-tight` | 24 / 30 px |
| Título de tarjeta o sección | `text-base font-semibold` | 16 px |
| Texto e inputs | `text-base` | 16 px. Si es menor, el iPhone hace zoom al escribir |
| Texto secundario | `text-sm text-muted-foreground` | 14 px |
| Mínimo absoluto | — | 13 px |

## 4. Forma y espacio

- **Radio:** `--radius: 0.75rem` (12 px) en las tarjetas. Los botones e inputs usan el radio menor que shadcn deriva de ese valor.
- **Sombras:** ninguna en las tarjetas, que llevan un borde de 1 px `--border`. Solo los menús y los diálogos usan la sombra por defecto de shadcn.
- **Espacio:** escala de Tailwind. Tarjetas con `p-4`, separación entre tarjetas `gap-3` y margen lateral de 16 px en móvil (`px-4`).
- **Íconos:** Lucide, que ya viene con shadcn. 20 px en botones y 22 px en la navegación.

## 5. Patrones (EM-4 deja un ejemplo de cada uno)

- **Botón:** un solo botón principal por pantalla (`bg-primary`). El resto usa `variant="outline"` o `"ghost"`.
- **Tarjeta de oferta:** título, organización con el check de verificada, chips (tipo, modalidad y horario), anillo de puntaje con `--match`, desglose en 4 barras, explicación y botones "Postular" y "Ver detalle".
- **Formulario:** secciones con título, cada campo con su `<label>` visible, el error debajo del campo y el botón de guardar al final. En móvil, el botón de guardar ocupa todo el ancho.
- **Estado vacío:** ícono de Lucide, una frase que dice qué pasa y un botón con la acción ("Completa tu perfil").
- **Navegación:** en móvil, barra inferior con Inicio (`House`), Ofertas (`Search`), Postulaciones (`FileText`) y Perfil (`User`). Desde `md`, menú lateral.

### Pantalla de referencia (móvil, 360 px)

La pantalla "Ofertas recomendadas" (EM-20) con la guía aplicada. Las demás pantallas siguen las mismas piezas.

```text
┌──────────────────────────────────┐
│ [■] EncajaMatch             (MR) │  ← barra superior: isotipo 24 px + logotipo 18 px, fondo --card
├──────────────────────────────────┤
│ Recomendadas para ti             │  ← título de página: text-2xl font-bold
│ 3 ofertas encajan con tu perfil  │  ← text-sm text-muted-foreground
│ ┌──────────────────────────────┐ │  ← tarjeta: --card, borde --border, radio 12 px, p-4
│ │Practicante de análisis   ╭──╮│ │  ← título de tarjeta: text-base font-semibold
│ │de datos                  │82││ │  ← anillo de puntaje en --match
│ │Empresa Demo SAC (verif.) ╰──╯│ │  ← organización + check de verificada
│ │[Práctica preprofesional]     │ │  ← chips: --secondary / --secondary-foreground
│ │[Remoto] [Tardes, 20 h]       │ │
│ │Afinidad     ███████░░░  74%  │ │  ← desglose: 4 barras en --match, valor a la derecha
│ │Obligatorias ██████████ 100%  │ │
│ │Horario      ███████░░░  67%  │ │
│ │Cercanía     ██████████ 100%  │ │
│ │Coincides en 4 de 5           │ │  ← explicación del LLM: text-sm
│ │habilidades. Tu horario de    │ │
│ │tardes encaja. Te falta       │ │
│ │Power BI.                     │ │
│ │[  Postular  ] [ Ver detalle ]│ │  ← primary + outline, mitad y mitad
│ └──────────────────────────────┘ │
│ ┌──────────────────────────────┐ │
│ │Voluntariado digital      (71)│ │  ← resto de resultados, misma tarjeta
│ └──────────────────────────────┘ │
├──────────────────────────────────┤
│  Inicio  Ofertas  Postul. Perfil │  ← barra inferior; el activo va en --primary
└──────────────────────────────────┘
```

Desde `md` (768 px), la barra inferior pasa a ser un menú lateral y las tarjetas se muestran en 2 columnas.

## 6. Tono de los textos

- Tuteo y frases cortas.
- Botones con verbos: "Postular", "Guardar perfil", "Publicar oferta".
- Los errores dicen qué pasó y qué hacer: "Tu CV parece una imagen escaneada; sube un PDF con texto".
- Sin mayúsculas sostenidas ni signos de exclamación.

## 7. Tema para shadcn (`web/src/app/globals.css`)

EM-4 reemplaza los valores de `:root` que genera shadcn por estos y borra el bloque `.dark`:

```css
:root {
  --radius: 0.75rem;
  --background: #F8FAFC;
  --foreground: #0F172A;
  --card: #FFFFFF;
  --card-foreground: #0F172A;
  --popover: #FFFFFF;
  --popover-foreground: #0F172A;
  --primary: #4338CA;
  --primary-foreground: #FFFFFF;
  --secondary: #EEF2FF;
  --secondary-foreground: #3730A3;
  --muted: #F1F5F9;
  --muted-foreground: #475569;
  --accent: #EEF2FF;            /* fondo al pasar el cursor (shadcn); no es el color de match */
  --accent-foreground: #3730A3;
  --destructive: #B91C1C;
  --border: #E2E8F0;
  --input: #E2E8F0;
  --ring: #4338CA;
  /* tokens propios de EncajaMatch */
  --match: #059669;
  --exito: #15803D;
  --aviso: #B45309;
}

@theme inline {
  --font-sans: var(--font-inter);
  --color-match: var(--match);   /* clases bg-match, text-match… */
  --color-exito: var(--exito);
  --color-aviso: var(--aviso);
}
```

Y en `web/src/app/layout.tsx`:

```tsx
import { Inter } from "next/font/google";
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
// <html lang="es" className={inter.variable}> … <body className="font-sans bg-background text-foreground">
```

## 8. Registro de la decisión

El 29 de noviembre de 2026 se compararon tres propuestas, aplicadas a la misma pantalla de referencia. Se eligió **A**.

| | **A: Confianza (elegida)** | B: Energía | C: Impacto |
|---|---|---|---|
| Colores | Índigo `#4338CA` + verde `#059669` | Naranja quemado `#C2410C` + violeta `#6D28D9` | Verde azulado `#0F766E` + ámbar `#D97706` |
| Fuente | Inter | Plus Jakarta Sans | Nunito |
| Logo | Dos cuadros que se superponen | Una pieza de rompecabezas que entra en otra | Dos círculos; la intersección es el match |
| Transmite | Seriedad y orden | Energía y cercanía | Propósito y comunidad |
| Radio de las tarjetas | 12 px | 16 px, botones redondos | 20 px |

Cambio respecto a la propuesta original: el texto secundario pasó de `#64748B` a `#475569`, porque el primero da 4,3:1 sobre `--muted` (por debajo de AA) y el nuevo da 6,9:1.
