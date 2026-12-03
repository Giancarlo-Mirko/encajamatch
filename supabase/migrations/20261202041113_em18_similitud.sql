-- EM-18 · Similitud vectorial de estudiantes y ofertas.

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
    and o.fecha_limite >= current_date
$$;

create or replace function public.similitud_estudiantes(p_oferta uuid)
returns table (estudiante_id uuid, similitud double precision)
language sql
stable
security definer
set search_path = ''
as $$
  select
    e.id,
    (1 - (e.embedding OPERATOR(extensions.<=>) o.embedding))::double precision
  from public.ofertas as o
  join public.estudiantes as e on true
  where o.id = p_oferta
    and o.embedding is not null
    and e.embedding is not null
    and e.visible_para_organizaciones = true
$$;

revoke all on function public.similitud_ofertas(uuid) from public, anon, authenticated;
revoke all on function public.similitud_estudiantes(uuid) from public, anon, authenticated;
grant execute on function public.similitud_ofertas(uuid) to service_role;
grant execute on function public.similitud_estudiantes(uuid) to service_role;
