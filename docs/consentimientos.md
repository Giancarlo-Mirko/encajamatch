# EncajaMatch · Textos de consentimiento y privacidad

> **Borrador para un proyecto académico; no es asesoría legal.** Sigue los principios de la Ley N.° 29733, Ley de Protección de Datos Personales, y de su reglamento: el consentimiento debe ser previo, libre, expreso, inequívoco e informado. Si la plataforma se llega a usar con usuarios reales, hay que revisarlo con un abogado e inscribir el banco de datos ante la Autoridad Nacional de Protección de Datos Personales (ANPD).
>
> **Datos definidos por el LT:** el contacto es giancarlo1234522@gmail.com, la edad mínima es 18 años y la política rige desde el 3 de diciembre de 2026 (salida a producción de v0.1). Si cambia el texto de la política, se actualiza la fecha. Si se agrega un uso nuevo de los datos, hay que volver a pedir el consentimiento.

## Dónde va cada texto

| Texto | Dónde aparece | Ticket | ¿Es obligatorio? |
|-------|---------------|--------|------------------|
| A. Aviso de registro | Debajo del botón "Crear cuenta" | EM-9 | Solo informa; no es una casilla |
| B. Consentimiento del CV | Antes de subir el CV | EM-11 | Sí, para poder subir el CV |
| C. Visibilidad como candidato | Perfil de estudiante | EM-10 | No. Viene desmarcada |
| D. Compromiso de la organización | Perfil de organización | EM-12 | Sí, para guardar el perfil |
| E. Política de privacidad | Página `/privacidad` | EM-9 | — |

**Reglas para la web:**

- Las casillas **nunca** vienen marcadas.
- Se guarda la fecha y hora de cada aceptación (`consentimiento_cv_en`, `compromiso_datos_en`).
- Retirar un consentimiento debe ser tan fácil como darlo: desmarcar la casilla o eliminar el CV.
- Los textos se copian tal cual. Si hace falta cambiarlos, se cambian aquí en un PR.

---

## A. Aviso en el registro (EM-9)

> Al crear tu cuenta confirmas que tienes 18 años o más. EncajaMatch usa tu nombre y tu correo para darte acceso a la plataforma. Más información en la [Política de privacidad](/privacidad).

## B. Consentimiento del CV (EM-11)

**Casilla:**

> ☐ Autorizo a EncajaMatch a guardar y analizar mi CV para recomendarme ofertas, y a mostrarlo solo a las organizaciones a cuyas ofertas postule. [Más información](/privacidad#cv)

**Debajo de la casilla (siempre visible):**

> Tu CV se analiza con inteligencia artificial para calcular qué ofertas encajan contigo. La IA solo recomienda: quien decide es la organización. Puedes eliminar tu CV cuando quieras. No incluyas tu DNI, tu dirección exacta, datos de salud ni foto.

## C. Visibilidad como candidato (EM-10)

**Casilla (desmarcada por defecto):**

> ☐ Quiero aparecer como candidato sugerido. Las organizaciones verificadas verán mi nombre, carrera, ciclo y habilidades, pero no mi CV ni mi correo. [Más información](/privacidad#visibilidad)

**Debajo de la casilla:**

> Es opcional y no cambia tus recomendaciones. Puedes desactivarlo cuando quieras.

## D. Compromiso de la organización (EM-12)

**Casilla:**

> ☐ Me comprometo a usar los datos de los postulantes solo para evaluar sus postulaciones a nuestras ofertas, a no compartirlos con terceros y a no conservarlos fuera de EncajaMatch más tiempo del necesario para el proceso de selección.

---

## E. Política de privacidad (página `/privacidad`, EM-9)

En la página, las secciones 3 y 4 llevan `id="cv"` e `id="visibilidad"`, para que funcionen los enlaces de las casillas.

### Política de privacidad de EncajaMatch

*Vigente desde el 3 de diciembre de 2026*

**1. Quién es responsable de tus datos**

EncajaMatch es un proyecto académico del Grupo 11 del curso de Desarrollo de Software con IA. Para cualquier consulta sobre tus datos, escríbenos a giancarlo1234522@gmail.com.

**2. Qué datos usamos y para qué**

| Datos | Para qué los usamos | Por qué podemos usarlos |
|-------|---------------------|-------------------------|
| Nombre y correo | Crear y gestionar tu cuenta | Son necesarios para darte el servicio |
| Perfil de estudiante: carrera, ciclo, habilidades, disponibilidad, modalidad y ubicación | Recomendarte ofertas compatibles | Son necesarios para darte el servicio |
| Tu CV y el texto que se extrae de él | Ver la sección 3 | Tu consentimiento (casilla del CV) |
| Tu perfil visible como candidato sugerido | Ver la sección 4 | Tu consentimiento (casilla de visibilidad) |
| Datos de la organización: nombre, tipo, RUC y descripción | Verificar a la organización y publicar sus ofertas | Son necesarios para darte el servicio |

El matching **no usa** tu edad, tu género ni tu foto.

**3. Tu CV**

- Guardamos el archivo en un almacenamiento privado al que solo tú tienes acceso.
- Extraemos su texto y lo convertimos en una representación numérica para compararlo con las ofertas. Este análisis se hace con inteligencia artificial.
- La IA solo recomienda. Ninguna decisión sobre ti se toma de forma automática: quien decide es la organización.
- Solo pueden ver tu CV las organizaciones a cuyas ofertas postules, y lo ven con un enlace temporal.
- Si eliminas tu CV, borramos el archivo, el texto extraído y su representación numérica.

**4. Aparecer como candidato sugerido**

- Si activas esta opción, las organizaciones verificadas pueden ver tu nombre, carrera, ciclo y habilidades, además del puntaje y la explicación de por qué encajas con su oferta.
- No ven tu CV ni tu correo, salvo que postules a su oferta.
- Es opcional, no cambia tus recomendaciones y puedes desactivarla cuando quieras desde tu perfil.

**5. Con quién compartimos tus datos**

- Con las organizaciones, solo en los casos de las secciones 3 y 4.
- Con los proveedores tecnológicos que procesan los datos por encargo nuestro: Supabase (base de datos y archivos), Vercel (alojamiento de la web) y OpenAI (análisis del texto con IA). Estos proveedores pueden estar fuera del Perú, así que tus datos pueden transferirse a otros países.
- No vendemos ni cedemos tus datos a nadie más.

**6. Cuánto tiempo guardamos tus datos**

Mientras tengas tu cuenta. Si eliminas tu CV o nos pides eliminar tu cuenta, borramos tus datos. Como es un proyecto académico, al terminar el curso eliminaremos todos los datos de la plataforma.

**7. Tus derechos**

Puedes acceder a tus datos, rectificarlos, pedir que los eliminemos u oponerte a su uso (derechos ARCO). También puedes retirar tu consentimiento en cualquier momento: desmarcando la casilla de visibilidad, eliminando tu CV o escribiéndonos a giancarlo1234522@gmail.com. Si no estás conforme con nuestra respuesta, puedes presentar un reclamo ante la Autoridad Nacional de Protección de Datos Personales del Ministerio de Justicia y Derechos Humanos.

**8. Qué pasa si no das tu consentimiento**

Puedes usar EncajaMatch igual:

- Sin CV, tus recomendaciones se basan solo en tu perfil y no podrás postular.
- Sin activar la visibilidad, no aparecerás como candidato sugerido, pero sí podrás postular.

**9. Seguridad y cookies**

Cada usuario solo accede a sus propios datos, los CV se guardan en un almacenamiento privado y todas las conexiones están cifradas (HTTPS). Usamos solo las cookies necesarias para mantener tu sesión iniciada.

**10. Edad mínima**

EncajaMatch está dirigido a personas de 18 años o más.
