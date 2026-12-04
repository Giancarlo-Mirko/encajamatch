-- EM-2 · Criterios de seguridad y de datos. Se ejecuta con: supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(15);

-- Datos propios del test (se deshacen con el rollback del final).
insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-4111-8111-111111111111', 'est-a@test.local', '{"rol": "estudiante", "nombre": "Est A"}'),
  ('22222222-2222-4222-8222-222222222222', 'est-b@test.local', '{"rol": "estudiante", "nombre": "Est B"}'),
  ('33333333-3333-4333-8333-333333333333', 'org-v@test.local', '{"rol": "organizacion", "nombre": "Org V"}'),
  ('44444444-4444-4444-8444-444444444444', 'org-n@test.local', '{"rol": "organizacion", "nombre": "Org N"}');
insert into public.estudiantes (id) values
  ('11111111-1111-4111-8111-111111111111'), ('22222222-2222-4222-8222-222222222222');
insert into public.organizaciones (id, nombre, tipo, verificada, compromiso_datos_en) values
  ('33333333-3333-4333-8333-333333333333', 'Org Verificada', 'empresa', true, now()),
  ('44444444-4444-4444-8444-444444444444', 'Org Nueva', 'ong', false, now());
insert into public.ofertas (id, organizacion_id, titulo, estado) values
  ('aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa', '33333333-3333-4333-8333-333333333333', 'Oferta en borrador', 'borrador');
insert into public.ofertas (id, organizacion_id, tipo, titulo, actividades, responsabilidades, bloques,
                            horas_semana, fecha_inicio, duracion_meses, modalidad, fecha_limite, estado) values
  ('bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb', '33333333-3333-4333-8333-333333333333', 'voluntariado',
   'Oferta publicada vigente', 'a', 'r', '{lun-manana}', 4, current_date, 3, 'remoto', current_date + 30, 'publicada');

-- ───────── Alta de usuarios ─────────
select is((select rol::text from public.perfiles where id = '11111111-1111-4111-8111-111111111111'),
  'estudiante', 'El alta crea el perfil con el rol de la metadata');
select throws_ok(
  $$ insert into auth.users (id, email, raw_user_meta_data)
     values ('55555555-5555-4555-8555-555555555555', 'admin@test.local', '{"rol": "admin"}') $$,
  '22023', null, 'Nadie puede registrarse como admin');

-- ───────── Como estudiante A ─────────
set local role authenticated;
set local request.jwt.claims = '{"sub": "11111111-1111-4111-8111-111111111111", "role": "authenticated"}';

select is((select count(*)::int from public.estudiantes), 1, 'Un estudiante solo ve su propia fila');
select is((select count(*)::int from public.ofertas where id = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa'), 0,
  'Una oferta en borrador no es visible para otros usuarios');
select throws_ok(
  $$ update public.perfiles set rol = 'admin' where id = '11111111-1111-4111-8111-111111111111' $$,
  '42501', null, 'Un usuario no puede cambiar su propio rol');
select throws_ok(
  $$ insert into public.postulaciones (estudiante_id, oferta_id)
     values ('11111111-1111-4111-8111-111111111111', 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb') $$,
  '42501', null, 'No se puede postular sin haber subido el CV');

-- ───────── Como organización no verificada ─────────
set local request.jwt.claims = '{"sub": "44444444-4444-4444-8444-444444444444", "role": "authenticated"}';

select throws_ok(
  $$ update public.organizaciones set verificada = true where id = '44444444-4444-4444-8444-444444444444' $$,
  '42501', null, 'Una organización no puede marcarse a sí misma como verificada');
select throws_ok(
  $$ insert into public.ofertas (organizacion_id, tipo, titulo, actividades, responsabilidades, bloques,
                                 horas_semana, fecha_inicio, duracion_meses, modalidad, fecha_limite, estado)
     values ('44444444-4444-4444-8444-444444444444', 'voluntariado', 'Oferta de org nueva', 'a', 'r',
             '{lun-manana}', 4, current_date, 3, 'remoto', current_date + 30, 'publicada') $$,
  '42501', null, 'Una organización no verificada no puede publicar');
select lives_ok(
  $$ insert into public.ofertas (organizacion_id, titulo, estado)
     values ('44444444-4444-4444-8444-444444444444', 'Borrador de org nueva', 'borrador') $$,
  'Una organización no verificada sí puede guardar borradores');
select throws_ok(
  $$ select public.admin_verificar_organizacion('44444444-4444-4444-8444-444444444444') $$,
  '42501', null, 'Solo el admin puede verificar organizaciones');

reset role;

-- ───────── Restricciones de datos ─────────
select throws_ok(
  $$ insert into public.ofertas (organizacion_id, titulo, estado)
     values ('33333333-3333-4333-8333-333333333333', 'Publicada incompleta', 'publicada') $$,
  '23514', null, 'Una oferta publicada tiene que estar completa');
select throws_ok(
  $$ insert into public.ofertas (organizacion_id, titulo, modalidad)
     values ('33333333-3333-4333-8333-333333333333', 'Presencial sin lugar', 'presencial') $$,
  '23514', null, 'Una oferta presencial o híbrida necesita ubicación');
select results_eq(
  $$ select file_size_limit, allowed_mime_types from storage.buckets where id = 'cvs' $$,
  $$ values (2097152::bigint, array['application/pdf']::text[]) $$,
  'El bucket cvs acepta solo PDF de hasta 2 MB');
select ok(
  (select count(*) from public.ubigeos) >= 1890
    and not exists (select 1 from public.ubigeos where codigo !~ '^[0-9]{6}$'),
  'El catálogo de ubigeos tiene todos los distritos del Perú con códigos de 6 dígitos');
select is((select busqueda from public.ubigeos where codigo = '150102'), 'ancon lima lima',
  'La búsqueda de ubigeos no tiene tildes ("ancon" encuentra Ancón)');

select * from finish();
rollback;
