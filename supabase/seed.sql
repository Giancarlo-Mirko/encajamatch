-- Seed mínimo de EncajaMatch (EM-2). Solo datos ficticios.
-- Usuarios de prueba: todos con la contraseña Prueba123! (ver README).
-- EM-8 lo amplía con unos 20 estudiantes y 20 ofertas.

-- ───────────────────── Usuarios (auth) ─────────────────────
-- Los campos de token van en '' (no null) porque Supabase Auth falla al leerlos como null.
do $$
declare
  u record;
begin
  for u in
    select * from (values
      ('00000000-0000-4000-a000-000000000001'::uuid, 'admin@encajamatch.test',            '{"rol": "organizacion", "nombre": "Admin EncajaMatch"}'::jsonb),
      ('00000000-0000-4000-a000-0000000000a1'::uuid, 'ong.educa@encajamatch.test',        '{"rol": "organizacion", "nombre": "ONG Educa Ejemplo"}'::jsonb),
      ('00000000-0000-4000-a000-0000000000a2'::uuid, 'empresa.datos@encajamatch.test',    '{"rol": "organizacion", "nombre": "Empresa Datos Demo SAC"}'::jsonb),
      ('00000000-0000-4000-a000-0000000000a3'::uuid, 'asociacion.verde@encajamatch.test', '{"rol": "organizacion", "nombre": "Asociación Verde Prueba"}'::jsonb),
      ('00000000-0000-4000-a000-0000000000e1'::uuid, 'estudiante1@encajamatch.test',      '{"rol": "estudiante", "nombre": "Lucía Quispe"}'::jsonb),
      ('00000000-0000-4000-a000-0000000000e2'::uuid, 'estudiante2@encajamatch.test',      '{"rol": "estudiante", "nombre": "Diego Mamani"}'::jsonb),
      ('00000000-0000-4000-a000-0000000000e3'::uuid, 'estudiante3@encajamatch.test',      '{"rol": "estudiante", "nombre": "Valeria Torres"}'::jsonb)
    ) as t(id, email, meta)
  loop
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, recovery_token, email_change_token_new, email_change,
      email_change_token_current, phone_change, phone_change_token, reauthentication_token
    ) values (
      '00000000-0000-0000-0000-000000000000', u.id, 'authenticated', 'authenticated', u.email,
      extensions.crypt('Prueba123!', extensions.gen_salt('bf')), now(),
      '{"provider": "email", "providers": ["email"]}', u.meta, now(), now(),
      '', '', '', '', '', '', '', ''
    );
    insert into auth.identities (provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (u.id::text, u.id, jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
            'email', now(), now(), now());
  end loop;
end
$$;

-- El admin se crea como usuario normal y luego se le asigna el rol, igual que en producción.
update public.perfiles set rol = 'admin' where id = '00000000-0000-4000-a000-000000000001';

-- ───────────────────── Organizaciones ─────────────────────
insert into public.organizaciones (id, nombre, tipo, ruc, descripcion, verificada, compromiso_datos_en) values
  ('00000000-0000-4000-a000-0000000000a1', 'ONG Educa Ejemplo', 'ong', null,
   'Organización ficticia que impulsa la educación digital en Arequipa.', true, now()),
  ('00000000-0000-4000-a000-0000000000a2', 'Empresa Datos Demo SAC', 'empresa', '20000000001',
   'Empresa ficticia de analítica de datos con oficinas en Lima y Cusco.', true, now()),
  ('00000000-0000-4000-a000-0000000000a3', 'Asociación Verde Prueba', 'ong', null,
   'Organización ficticia pendiente de verificación.', false, now());

-- ───────────────────── Estudiantes ─────────────────────
insert into public.estudiantes (
  id, carrera, ciclo, habilidades, tipos_buscados, modalidades, ubigeo, bloques, horas_disponibles,
  presentacion, cv_texto, visible_para_organizaciones
) values
  ('00000000-0000-4000-a000-0000000000e1', 'ingenieria-de-sistemas', 8,
   '{python,sql,excel,git}', '{practica_preprofesional,practica_profesional}', '{remoto,hibrido}', '150122',
   '{lun-tarde,mar-tarde,mie-tarde,jue-tarde,vie-tarde}', 20,
   'Estudiante de sistemas interesada en análisis de datos.',
   'Proyecto de curso: tablero de ventas con SQL y Excel. Scripts de limpieza de datos en Python. Control de versiones con Git.',
   true),
  ('00000000-0000-4000-a000-0000000000e2', 'psicologia', 6,
   '{comunicacion-oral,investigacion,psicologia-educativa,trabajo-en-equipo}', '{voluntariado,practica_preprofesional}',
   '{presencial,hibrido}', '040103',
   '{lun-manana,mar-manana,mie-manana,jue-manana,vie-manana,sab-manana}', 15,
   'Estudiante de psicología con interés en educación.',
   'Voluntario en talleres de lectura para niños. Apoyo en investigación sobre hábitos de estudio.',
   true),
  ('00000000-0000-4000-a000-0000000000e3', 'administracion', 9,
   '{excel,gestion-de-proyectos,atencion-al-cliente,ingles-intermedio}', '{practica_profesional}', '{presencial}',
   '080101',
   '{lun-manana,lun-tarde,mar-manana,mar-tarde,mie-manana,mie-tarde,jue-manana,jue-tarde,vie-manana,vie-tarde}', 30,
   'Estudiante de administración con experiencia en atención al cliente.',
   'Prácticas de verano en atención al cliente. Coordinación de un evento universitario de 200 personas.',
   false);

-- ───────────────────── Ofertas ─────────────────────
insert into public.ofertas (
  id, organizacion_id, tipo, titulo, actividades, responsabilidades, carreras, ciclo_min,
  habilidades_obligatorias, habilidades_deseables, bloques, horas_semana, fecha_inicio, duracion_meses,
  modalidad, ubigeo, direccion, dias_presenciales, vacantes, fecha_limite, subvencion, beneficios, estado
) values
  ('00000000-0000-4000-b000-000000000001', '00000000-0000-4000-a000-0000000000a2', 'practica_preprofesional',
   'Practicante de análisis de datos',
   'Limpiar bases de datos de clientes, construir reportes en Excel y consultas SQL, apoyar en tableros de Power BI.',
   'Entregar un reporte semanal y documentar las consultas.',
   '{ingenieria-de-sistemas,estadistica,ciencias-de-la-computacion}', 6, '{sql,excel}', '{python,power-bi}',
   '{lun-tarde,mar-tarde,mie-tarde,jue-tarde,vie-tarde}', 20, '2027-01-04', 6,
   'remoto', null, null, null, 2, '2026-12-20', 1130, 'Subvención mensual y certificado de prácticas.', 'publicada'),
  ('00000000-0000-4000-b000-000000000002', '00000000-0000-4000-a000-0000000000a1', 'voluntariado',
   'Voluntariado en alfabetización digital',
   'Enseñar a adultos mayores a usar el celular, el correo y la banca por internet.',
   'Preparar las sesiones y registrar la asistencia.',
   '{}', 1, '{ofimatica}', '{docencia,comunicacion-oral}',
   '{mar-manana,sab-manana}', 6, '2027-01-09', 3,
   'hibrido', '040103', 'Centro comunitario de Cayma (dirección ficticia)', 1, 10, '2026-12-31', null,
   'Certificado de voluntariado.', 'publicada'),
  ('00000000-0000-4000-b000-000000000003', '00000000-0000-4000-a000-0000000000a1', 'practica_preprofesional',
   'Practicante de psicología educativa',
   'Aplicar evaluaciones de hábitos de estudio y apoyar talleres para escolares.',
   'Registrar resultados y preparar informes para el equipo.',
   '{psicologia}', 5, '{psicologia-educativa,comunicacion-oral}', '{investigacion}',
   '{lun-manana,mar-manana,mie-manana,jue-manana,vie-manana}', 15, '2027-01-11', 4,
   'presencial', '040101', 'Sede central de la ONG (dirección ficticia)', null, 1, '2026-12-27', 600,
   'Subvención mensual y constancia.', 'publicada'),
  ('00000000-0000-4000-b000-000000000004', '00000000-0000-4000-a000-0000000000a2', 'practica_profesional',
   'Asistente de gestión de proyectos',
   'Hacer seguimiento a cronogramas, preparar actas y coordinar con proveedores.',
   'Mantener actualizado el tablero del proyecto.',
   '{administracion,ingenieria-industrial}', 8, '{excel,gestion-de-proyectos}', '{ingles-intermedio}',
   '{lun-manana,lun-tarde,mar-manana,mar-tarde,mie-manana,mie-tarde,jue-manana,jue-tarde,vie-manana,vie-tarde}', 30,
   '2027-01-04', 6, 'presencial', '080101', 'Oficina Cusco (dirección ficticia)', null, 1, '2026-12-23', 1300,
   'Subvención mensual y seguro.', 'publicada'),
  ('00000000-0000-4000-b000-000000000005', '00000000-0000-4000-a000-0000000000a2', null,
   'Analista de marketing digital (borrador)',
   null, null, '{}', 1, '{}', '{}', '{}', null, null, null, null, null, null, null, 1, null, null, null, 'borrador');

-- ───────────────────── Postulaciones ─────────────────────
insert into public.postulaciones (estudiante_id, oferta_id, estado) values
  ('00000000-0000-4000-a000-0000000000e1', '00000000-0000-4000-b000-000000000001', 'enviada');
