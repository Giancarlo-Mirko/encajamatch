-- EM-38 · Correcciones de la revisión de punta a punta.

-- 1. «Hoy» es la fecha de Lima, no la del servidor (UTC). Con current_date, el último día de una oferta
--    dejaba de aceptar postulaciones a las 19:00 de Lima, aunque la web la mostraba vigente.
create or replace function public.hoy_en_lima()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'America/Lima')::date
$$;

drop policy "postulaciones: postular" on public.postulaciones;
create policy "postulaciones: postular" on public.postulaciones for insert to authenticated
  with check (
    estudiante_id = (select auth.uid())
    and estado = 'enviada'
    and exists (select 1 from public.estudiantes e where e.id = estudiante_id and e.cv_path is not null)
    and exists (
      select 1 from public.ofertas o
      where o.id = oferta_id and o.estado = 'publicada' and o.fecha_limite >= public.hoy_en_lima()
    )
  );

create or replace function public.similitud_ofertas(p_estudiante uuid)
returns table (oferta_id uuid, similitud double precision)
language sql
stable
security definer
set search_path = ''
as $$
  select
    o.id,
    (1 - (o.embedding OPERATOR(extensions.<=>) e.embedding))::double precision
  from public.estudiantes as e
  join public.ofertas as o on true
  where e.id = p_estudiante
    and e.embedding is not null
    and o.embedding is not null
    and o.estado = 'publicada'
    and o.fecha_limite >= public.hoy_en_lima()
$$;

-- 2. Una postulación solo avanza: enviada → en_revision → aceptada | rechazada (lo mismo que ofrece la web, EM-23).
--    La RLS deja a la organización cambiar el estado de las postulaciones de sus ofertas, pero no decía a cuál.
create or replace function public.validar_transicion_postulacion()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.estado is distinct from old.estado and not (
    (old.estado = 'enviada' and new.estado = 'en_revision')
    or (old.estado = 'en_revision' and new.estado in ('aceptada', 'rechazada'))
  ) then
    raise exception 'Cambio de estado no permitido: % → %', old.estado, new.estado using errcode = '23514';
  end if;
  return new;
end
$$;

create trigger postulaciones_transicion
  before update of estado on public.postulaciones
  for each row execute function public.validar_transicion_postulacion();
