# EncajaMatch · Visión del proyecto

> **Prácticas y voluntariados que encajan contigo.**

Grupo 11 · Curso de Desarrollo de Software con IA · Clave Jira: `EM` · Del lun 30 nov al jue 10 dic de 2026 (2 sprints de una semana)

---

## 1. Problema

Los estudiantes buscan prácticas y voluntariados en grupos de WhatsApp, Facebook y murales. Las ofertas llegan incompletas: no dicen el horario, la modalidad ni qué se hará realmente, así que se postula a ciegas. Las organizaciones, por su parte, reciben postulantes que no encajan con lo que necesitan.

## 2. Objetivo

**Objetivo general.** Construir y desplegar una PWA en la que las organizaciones publiquen ofertas estructuradas de prácticas y voluntariado. Un motor de matching con IA recomienda a cada estudiante las ofertas compatibles y a cada organización los candidatos idóneos, y **explica por qué encajan**.

**Objetivos específicos (medibles):**

| # | Objetivo | Cómo lo comprobamos |
|---|----------|---------------------|
| O1 | Ofertas 100 % estructuradas | No se puede publicar una oferta sin horario, modalidad, actividades y perfil requerido |
| O2 | Matching explicable | Cada recomendación muestra un puntaje de 0 a 100, su desglose en 4 criterios y 2–3 líneas de explicación |
| O3 | Matching de calidad | En el set de evaluación (EM-8), la oferta correcta aparece en el top 3 en **al menos 8 de 10** estudiantes |
| O4 | Proceso trazable | Cada cambio en `main` se puede seguir así: ticket de Jira → rama → PR (revisado por el agente y por una persona) → deploy de preview |
| O5 | Costo controlado | El costo de la IA de todo el proyecto es **menor a US$ 5**. Todo lo demás corre en planes gratuitos |

## 3. Resultado esperado (qué entregamos el jueves 10 de diciembre)

1. **Una URL pública en Vercel** (producción desde `main`), instalable como app en el móvil y en el escritorio.
2. **Los 3 flujos de la demo funcionando de punta a punta** con datos semilla:
   - **Estudiante:** se registra → completa su perfil y sube su CV → ve las ofertas recomendadas con su explicación → postula → sigue el estado de su postulación.
   - **Organización:** se registra → el admin la verifica → publica una oferta → ve los candidatos sugeridos → acepta o rechaza postulaciones.
   - **Admin:** verifica organizaciones y despublica ofertas.
3. **Un repositorio que demuestra el método:** specs en `docs/`, contrato de la API, migraciones, tests del matching y el historial de PR revisados.
4. **Una presentación final con números reales:** resultado del set de evaluación, costo real de la IA, cantidad de tickets y PR, y qué hizo la IA frente a qué corregimos nosotros.

## 4. Usuarios y roles

| Rol | Qué puede hacer |
|-----|-----------------|
| **Estudiante** | Registrarse, completar su perfil (carrera, ciclo, habilidades, disponibilidad y modalidad), subir su CV, ver ofertas recomendadas, postular y seguir el estado de sus postulaciones |
| **Organización** (empresa u ONG) | Registrar su organización, publicar ofertas (cuando está verificada), ver candidatos sugeridos y gestionar postulaciones |
| **Admin** | Verificar organizaciones y despublicar ofertas. Se asigna a mano por SQL y nunca desde el registro |

## 5. Alcance del MVP

**Incluye**

- Registro e inicio de sesión con rol (email y contraseña)
- Perfil de estudiante con CV en PDF y consentimiento explícito
- Perfil de organización con verificación del admin
- Ofertas estructuradas (práctica preprofesional, práctica profesional o voluntariado)
- Listado público de ofertas con filtros y página de detalle
- Matching en ambos sentidos con puntaje, desglose y explicación
- Postulaciones con estados: `enviada → en_revision → aceptada | rechazada`
- PWA instalable y diseño responsive
- Cobertura de todo el Perú: la ubicación se elige entre todos los distritos del país (catálogo UBIGEO del INEI)

**Fuera de alcance (versión futura)**

- Chat interno, videollamadas o entrevistas dentro de la plataforma
- App móvil nativa (la PWA cubre el móvil)
- Notificaciones push
- OCR de CV escaneados (en el MVP solo se aceptan PDF con texto)
- Varias personas por organización (en el MVP es una cuenta por organización)
- Certificados digitales de voluntariado y pagos
- Login con Google y recuperación de contraseña

## 6. Requisitos no funcionales

| Requisito | Criterio verificable |
|-----------|----------------------|
| **PWA** | Instalable (manifest, íconos de 192 y 512 px y service worker). Muestra una página "Sin conexión" cuando no hay red. **Nunca** cachea datos personales |
| **Responsive** | Mobile-first. Usable a 360 px sin scroll horizontal. Cada pantalla se prueba a 360 px y a 1280 px. Los botones y controles táctiles miden al menos 44 px |
| **Seguridad** | RLS en todas las tablas. La *service role key* solo existe en Flask. Los CV están en un bucket privado |
| **Privacidad** | Consentimiento explícito para subir el CV y para aparecer como candidato sugerido (Ley N.° 29733). El matching **no usa** edad, género ni foto. Textos en [consentimientos.md](consentimientos.md) |
| **Rendimiento** | Recomendaciones en menos de 2 s si la explicación ya está en caché, y en menos de 10 s la primera vez |
| **Accesibilidad básica** | Todos los campos de los formularios tienen etiqueta, el contraste cumple el nivel AA y se puede navegar con el teclado |
| **Costo** | Vercel Hobby y Supabase Free. IA por debajo de US$ 5 (con límite de gasto configurado en OpenAI) |

## 7. Decisiones del LT

- [x] Duración: 2 sprints de una semana, con cierres el jueves 3 y el jueves 10 de diciembre ([backlog.md](backlog.md#plan-de-sprints))
- [x] Repo privado en la cuenta personal de GitHub del LT ([flujo-de-trabajo.md](flujo-de-trabajo.md#2-git-flow))
- [x] Asignación de tickets: se hace sprint a sprint, no por adelantado
- [x] Alcance geográfico: todo el Perú
- [x] Admin de la plataforma: Giancarlo Mirko (LT). El rol se le asigna por SQL
