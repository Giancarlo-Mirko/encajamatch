# Guion de la defensa · EncajaMatch

Unos 20 minutos más preguntas. Las notas de cada diapositiva están dentro de la presentación: pulsa **N** mientras presentas. Si el tiempo es menor, ver «Versión corta» al final.

## Reparto sugerido

| Bloque | Diapositivas | Tiempo | Quién |
|--------|--------------|--------|-------|
| Apertura y problema | 1–4 | 3 min | _por definir_ |
| Demo en vivo | 5 | 5 min | _por definir_ |
| Cómo funciona la IA | 6–10 | 5 min | _por definir_ |
| Requisitos del proyecto | 11–17 | 5 min | _por definir_ |
| Aprendizajes y cierre | 18–23 | 2 min | _por definir_ |

Conviene que cada integrante exponga un bloque: es una defensa grupal y suelen preguntar quién hizo qué.

## Demo (diapositiva 5)

Abrir https://encajamatch.vercel.app en otra pestaña antes de empezar, con las sesiones listas. Las contraseñas están en `cuentas-prueba.md`, que no está en git, y no se muestran en pantalla.

1. **Estudiante** (`estudiante1@encajamatch.test`): «Recomendaciones» → abrir una oferta → señalar el puntaje, el desglose y la explicación → postular → «Mis postulaciones».
2. **Organización** (`empresa.datos@encajamatch.test`): «Mis ofertas» → «Candidatos sugeridos» → «Postulantes» → «Pasar a revisión».
3. **Admin** (`admin@encajamatch.test`): verificar una organización pendiente.
4. **Si hay tiempo:** instalar la PWA en un celular.

Plan B si falla la red: un video grabado del mismo recorrido.

## Antes de exponer

- [ ] **Actualizar el costo de IA** con el panel de OpenAI. Diapositivas 4, 9 y 20, y la nota de la 9.
- [ ] **Grabar el video de respaldo** de la demo.
- [ ] **Probar las cuentas de la demo** en producción. Si se cambió la contraseña del admin, actualizar `cuentas-prueba.md`.
- [ ] **Agregar el agente revisor de PR al repo**, porque la diapositiva 16 lo presenta como la extensión propia.
- [ ] **Abrir una ejecución del CI en verde** en GitHub Actions para mostrarla en la diapositiva 15.
- [ ] **Probar la presentación en el proyector**: F para pantalla completa.
- [ ] **Llevar `presentacion-respaldo.pdf`** por si el navegador falla.

## Preguntas probables

- **¿Cómo evitan que la IA invente?** El LLM recibe solo datos estructurados del match, el prompt le prohíbe inventar y la respuesta se valida (2 o 3 oraciones). Si falla, el candidato se muestra sin texto.
- **¿Y si OpenAI se cae?** Los listados siguen funcionando sin explicación. Los perfiles y las ofertas se guardan igual; su vector se recalcula al volver a guardarlos.
- **¿Cómo se aseguran de que el agente siga las reglas?** Con `AGENTS.md`, tickets acotados, el CI obligatorio y la revisión del LT antes de cada merge.
- **¿Por qué OpenAI?** Un proveedor, una clave y un costo mínimo (decisión D4 de `docs/arquitectura.md`).
- **¿Qué es «En revisión»?** Un estado: la organización indica que está evaluando la postulación. El estudiante lo ve en «Mis postulaciones». Un trigger de la base solo deja avanzar enviada → en revisión → aceptada o rechazada.
- **¿Qué datos van a OpenAI?** A los embeddings, el texto del perfil profesional y del CV, nunca el nombre ni el contacto. Al LLM, solo las habilidades que coinciden, las que faltan, los horarios en común y la modalidad.
- **¿Usaron ODD?** No. Nuestro harness es `AGENTS.md` con `docs/` como fuente de verdad: Spec y Tasks en el backlog, y el Log en cada PR y en los cambios de alcance.

## Versión corta (10 minutos)

Diapositivas 1, 2, 5 (demo de 3 min), 7, 8, 11 a 17 (un minuto entre todas), 18 y 23.
