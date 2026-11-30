-- EM-8: cada par evaluado debe competir con al menos tres alternativas que pasen los filtros duros.
begin;
create extension if not exists pgtap with schema extensions;
select plan(5);

create temporary table em8_candidatas on commit drop as
with estudiantes_evaluacion(id) as (
  values
    ('00000000-0000-4000-a000-0000000000e4'::uuid),
    ('00000000-0000-4000-a000-0000000000e5'::uuid),
    ('00000000-0000-4000-a000-0000000000e6'::uuid),
    ('00000000-0000-4000-a000-0000000000e7'::uuid),
    ('00000000-0000-4000-a000-0000000000e8'::uuid),
    ('00000000-0000-4000-a000-0000000000e9'::uuid),
    ('00000000-0000-4000-a000-0000000000ea'::uuid),
    ('00000000-0000-4000-a000-0000000000eb'::uuid),
    ('00000000-0000-4000-a000-0000000000ec'::uuid),
    ('00000000-0000-4000-a000-0000000000ed'::uuid)
)
select ee.id as estudiante_id, o.id as oferta_id
from estudiantes_evaluacion ee
left join public.estudiantes e on e.id = ee.id
left join public.ofertas o
  on o.estado = 'publicada'
 and o.tipo = any (e.tipos_buscados)
 and o.modalidad = any (e.modalidades)
 and o.bloques && e.bloques
 and o.horas_semana <= e.horas_disponibles
 and e.ciclo >= o.ciclo_min
 and (cardinality(o.carreras) = 0 or e.carrera = any (o.carreras))
 and (o.modalidad = 'remoto' or left(o.ubigeo, 2) = left(e.ubigeo, 2));

select is_empty(
  $$
    select estudiante_id
    from em8_candidatas
    group by estudiante_id
    having count(oferta_id) < 4
  $$,
  'Los 10 estudiantes de evaluación tienen al menos 4 ofertas que pasan los filtros duros'
);

select ok(
  exists (
    select 1 from em8_candidatas
    where estudiante_id = '00000000-0000-4000-a000-0000000000e4'
      and oferta_id = '00000000-0000-4000-b000-000000000016'
  ),
  'La trampa remota pasa filtros y penaliza por habilidad y solape parcial'
);

select ok(
  exists (
    select 1 from em8_candidatas
    where estudiante_id = '00000000-0000-4000-a000-0000000000e5'
      and oferta_id = '00000000-0000-4000-b000-000000000017'
  ),
  'La trampa de Arequipa pasa filtros y penaliza por habilidad y solape parcial'
);

select ok(
  exists (
    select 1 from em8_candidatas
    where estudiante_id = '00000000-0000-4000-a000-0000000000e6'
      and oferta_id = '00000000-0000-4000-b000-000000000018'
  ),
  'La trampa híbrida de Lima pasa filtros y penaliza por habilidad y solape parcial'
);

select ok(
  (
    select count(*) = 1
       and bool_and(estudiante_id = '00000000-0000-4000-a000-0000000000f4'::uuid)
    from (
      select e.id as estudiante_id
      from public.estudiantes e
      left join public.ofertas o
        on o.estado = 'publicada'
       and o.tipo = any (e.tipos_buscados)
       and o.modalidad = any (e.modalidades)
       and o.bloques && e.bloques
       and o.horas_semana <= e.horas_disponibles
       and e.ciclo >= o.ciclo_min
       and (cardinality(o.carreras) = 0 or e.carrera = any (o.carreras))
       and (o.modalidad = 'remoto' or left(o.ubigeo, 2) = left(e.ubigeo, 2))
      group by e.id
      having count(o.id) = 0
    ) sin_candidatas
  ),
  'Solo estudiante20 queda sin candidatas intencionalmente para probar el estado vacío'
);

select * from finish();
rollback;
