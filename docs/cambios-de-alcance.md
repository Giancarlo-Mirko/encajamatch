# Cambios de alcance

El alcance de cada ticket está en [backlog.md](backlog.md), que es la fuente de verdad. Este registro dice **qué cambió, por qué y en qué PR**, para no perder la trazabilidad.

**Cuándo se anota:** cuando se agrega un ticket, cambia un criterio, se corrige un paso del backlog o se descarta un pedido. No se anotan las correcciones de redacción.

**Cómo se anota:** el cambio de alcance va en el backlog y en este registro, en el mismo PR. Después se sincroniza Jira.

| # | Fecha | Tickets | Cambio | Origen | PR |
|---|-------|---------|--------|--------|----|
| C-01 | 30 nov | EM-32 (nuevo) | Ticket para activar la IA real y medir el matching. Los tickets quedan independientes o en dos cadenas | Planificación del LT | #11 |
| C-02 | 30 nov | EM-8 | El set de evaluación y sus trampas tienen que pasar los filtros duros | Revisión del LT | #13 |
| C-03 | 30 nov | EM-32 | La medición se compara con una línea base sin IA | Revisión del LT | #14 |
| C-04 | 30 nov | EM-9 | Registro con apellidos aparte, confirmación de contraseña y botón para mostrarla | Pedido del LT | #17 |
| C-05 | 1 dic | EM-32 | Si la medición no llega, probar los nombres del catálogo en vez de los slugs al vectorizar | Revisión del PR de EM-17 (#19) | #22 |
| C-06 | 1 dic | EM-10, EM-12 | Guardar con `insert` y `update`, no con `upsert`: el `upsert` pide UPDATE sobre `id`, que los permisos por columna no dan | Implementación de EM-10 (#24) | #26 |
| C-07 | 1 dic | EM-9 | El nombre y los apellidos solo aceptan letras (con tildes y ñ), espacios, apóstrofo y guion | Pruebas del LT | #26 |
| C-08 | 1 dic | EM-33 (nuevo) | Mi cuenta: editar el nombre y cambiar la contraseña. Cambiar el correo queda fuera | Pruebas del LT | #26 |
| C-09 | 2 dic | EM-34 (nuevo) | Barra de perfil completo, de rojo a verde, con lo que falta. El mensaje dice que mejora las recomendaciones, no que la organización valida al estudiante | Pedido del LT | #27 |
| C-10 | 2 dic | — (descartado) | Guardar el DNI en el perfil. No se puede verificar con RENIEC, no sirve para el matching y es un dato personal más (Ley 29733); el texto B ya le pide al estudiante no incluirlo en el CV | Pedido del LT | #27 |
| C-11 | 2 dic | EM-35 (nuevo) | Enlaces «Postulantes (N)» y «Candidatos» en cada oferta de «Mis ofertas»: sin ellos, la organización solo llegaba a esas páginas escribiendo la URL | Pedido del LT, visto al cerrar EM-23 (#34) | #36 |
| C-12 | 4 dic | EM-19 | La explicación va en tercera persona neutra («Coincide en SQL y Excel…»), no con tuteo: la caché `explicaciones` guarda un texto por par estudiante–oferta y lo leen tanto el estudiante (EM-20) como la organización (EM-21) | Visto por el LT al revisar el PR #38 | #45 |
| C-13 | 9 dic | EM-19, EM-32 | `ia.explicar` separa la respuesta del LLM por oraciones, no por líneas: con IA real, gpt-4o-mini junta las 3 oraciones en un párrafo y la validación de «2 o 3 líneas» descartaba todas las explicaciones. Con `IA_MODO=fake` no se veía | Visto en EM-32 al medir con IA real; aprobado por el LT | #47 |
| C-14 | 9 dic | EM-36 (nuevo) | Las páginas públicas (`/`, `/ofertas`, `/privacidad`) muestran el menú de la app cuando hay sesión. Antes, al abrir «Ofertas» desde el menú, el estudiante o el admin perdía la navegación y veía «Ingresar» con la sesión abierta | Visto por el LT al probar producción (v1.0.0) | #49 |
| C-15 | 10 dic | EM-37 (nuevo), EM-36 | Landing nueva (portada con ejemplo de recomendación, ofertas recientes, cómo funciona, para quién es y privacidad). Con sesión, `/` muestra una cabecera superior con «Mi panel» y «Cerrar sesión» en vez del menú lateral de la app, que se veía a medias al pulsar el logo | Pedido del LT al probar v1.0.1 | #50 |
| C-16 | 10 dic | EM-38 (nuevo), EM-17, EM-21, EM-22, EM-24 | Correcciones de la revisión de punta a punta (Playwright por rol y revisión de código): fecha de Lima en la BD y en Flask, transiciones de postulación validadas en la BD, perfil y CV con la página oculta, CV escaneado sin perder el vector, y 9 detalles de la web. EM-17 ya no deja el vector en `error` con un CV escaneado; EM-21 no ofrece «Reintentar» con un 409; EM-22 compara con la fecha de Lima; el «Reintentar» de EM-24 es un enlace | Pedido del LT: «pruebas de punta a punta para encontrar hasta lo más mínimo» | #51 |
| C-17 | 10 dic | EM-39 (nuevo), EM-37, EM-38 | Al pasar del panel a «Ofertas», el menú de la app ya no desaparece un instante: mientras se lee la sesión, `/ofertas` muestra el menú del último rol visto. Cada página privada tiene su `loading.tsx` (esqueleto al instante al navegar) y `usuarioActual()` usa `"use cache: private"`, lo que quita el aviso de `Date.now()` de `npm run dev` que EM-38 dejó fuera. Reemplaza los `connection()` que EM-37 agregó para ese aviso | Visto por el LT al probar; aprobó el `loading.tsx` en el Sprint 3 | #52 |
