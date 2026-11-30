-- EM-2 · Esquema base de EncajaMatch: tipos, tablas, restricciones, seguridad (RLS) y storage.
-- Diseño: docs/arquitectura.md §5 (modelo de datos) y §6 (seguridad).

create extension if not exists vector with schema extensions;

-- ─────────────────────────────── Tipos ───────────────────────────────
create type public.rol as enum ('estudiante', 'organizacion', 'admin');
create type public.tipo_oferta as enum ('practica_preprofesional', 'practica_profesional', 'voluntariado');
create type public.modalidad as enum ('presencial', 'remoto', 'hibrido');
create type public.tipo_organizacion as enum ('empresa', 'ong');
create type public.estado_oferta as enum ('borrador', 'publicada', 'cerrada', 'despublicada');
create type public.estado_postulacion as enum ('enviada', 'en_revision', 'aceptada', 'rechazada');
create type public.estado_embedding as enum ('pendiente', 'listo', 'error');

-- Bloques horarios: {dia}-{franja}, 21 valores posibles.
create function public.bloques_validos(b text[]) returns boolean
language sql immutable set search_path = '' as $$
  select b <@ array[
    'lun-manana', 'lun-tarde', 'lun-noche', 'mar-manana', 'mar-tarde', 'mar-noche',
    'mie-manana', 'mie-tarde', 'mie-noche', 'jue-manana', 'jue-tarde', 'jue-noche',
    'vie-manana', 'vie-tarde', 'vie-noche', 'sab-manana', 'sab-tarde', 'sab-noche',
    'dom-manana', 'dom-tarde', 'dom-noche'
  ]::text[]
$$;

-- ───────────────────────────── Catálogos ─────────────────────────────
-- Los datos se cargan en la migración em2_catalogos.
create table public.carreras (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  nombre text not null unique
);

create table public.habilidades (
  slug text primary key check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  nombre text not null unique
);

create table public.ubigeos (
  codigo char(6) primary key check (codigo ~ '^[0-9]{6}$'),  -- INEI: DDPPdd
  departamento text not null,
  provincia text not null,
  distrito text not null,
  busqueda text not null  -- "distrito provincia departamento" en minúsculas y sin tildes
);

-- ────────────────────────────── Usuarios ─────────────────────────────
create table public.perfiles (
  id uuid primary key references auth.users (id) on delete cascade,
  rol public.rol not null,
  nombre text not null check (char_length(nombre) between 1 and 120),
  creado_en timestamptz not null default now()
);

create table public.estudiantes (
  id uuid primary key references public.perfiles (id) on delete cascade,
  carrera text references public.carreras (slug),
  ciclo smallint check (ciclo between 1 and 12),
  habilidades text[] not null default '{}',
  tipos_buscados public.tipo_oferta[] not null default '{}',
  modalidades public.modalidad[] not null default '{}',
  ubigeo char(6) references public.ubigeos (codigo),
  bloques text[] not null default '{}' check (public.bloques_validos(bloques)),
  horas_disponibles smallint check (horas_disponibles between 1 and 48),
  presentacion text check (char_length(presentacion) <= 500),
  cv_path text,
  cv_texto text,
  consentimiento_cv_en timestamptz,
  visible_para_organizaciones boolean not null default false,
  embedding extensions.vector(1536),
  embedding_modelo text,
  embedding_estado public.estado_embedding not null default 'pendiente',
  constraint cv_con_consentimiento check (cv_path is null or consentimiento_cv_en is not null)
);

create table public.organizaciones (
  id uuid primary key references public.perfiles (id) on delete cascade,
  nombre text not null check (char_length(nombre) between 2 and 160),
  tipo public.tipo_organizacion not null,
  ruc char(11) check (ruc ~ '^[0-9]{11}$'),
  descripcion text check (char_length(descripcion) <= 2000),
  verificada boolean not null default false,
  compromiso_datos_en timestamptz not null,  -- texto D de docs/consentimientos.md
  creado_en timestamptz not null default now()
);

-- ────────────────────────────── Ofertas ──────────────────────────────
-- Un borrador puede estar incompleto. Una oferta publicada tiene que estar completa (objetivo O1).
create table public.ofertas (
  id uuid primary key default gen_random_uuid(),
  organizacion_id uuid not null references public.organizaciones (id) on delete cascade,
  tipo public.tipo_oferta,
  titulo text not null check (char_length(titulo) between 5 and 140),
  actividades text,
  responsabilidades text,
  carreras text[] not null default '{}',  -- vacío = cualquier carrera
  ciclo_min smallint not null default 1 check (ciclo_min between 1 and 12),
  habilidades_obligatorias text[] not null default '{}',
  habilidades_deseables text[] not null default '{}',
  bloques text[] not null default '{}' check (public.bloques_validos(bloques)),
  horas_semana smallint check (horas_semana between 1 and 48),
  fecha_inicio date,
  duracion_meses smallint check (duracion_meses between 1 and 24),
  modalidad public.modalidad,
  ubigeo char(6) references public.ubigeos (codigo),
  direccion text,
  dias_presenciales smallint check (dias_presenciales between 1 and 6),
  vacantes smallint not null default 1 check (vacantes >= 1),
  fecha_limite date,
  subvencion numeric(8, 2) check (subvencion >= 0),
  beneficios text,
  estado public.estado_oferta not null default 'borrador',
  embedding extensions.vector(1536),
  embedding_modelo text,
  embedding_estado public.estado_embedding not null default 'pendiente',
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  constraint ubigeo_si_no_es_remota check (modalidad is null or modalidad = 'remoto' or ubigeo is not null),
  constraint completa_para_publicar check (
    estado = 'borrador' or (
      tipo is not null and actividades is not null and responsabilidades is not null
      and cardinality(bloques) > 0 and horas_semana is not null and fecha_inicio is not null
      and duracion_meses is not null and modalidad is not null and fecha_limite is not null
    )
  )
);
create index ofertas_organizacion_idx on public.ofertas (organizacion_id);
create index ofertas_estado_fecha_idx on public.ofertas (estado, fecha_limite);

-- ─────────────────────────── Postulaciones ───────────────────────────
create table public.postulaciones (
  id uuid primary key default gen_random_uuid(),
  estudiante_id uuid not null references public.estudiantes (id) on delete cascade,
  oferta_id uuid not null references public.ofertas (id) on delete cascade,
  estado public.estado_postulacion not null default 'enviada',
  creado_en timestamptz not null default now(),
  unique (estudiante_id, oferta_id)
);
create index postulaciones_oferta_idx on public.postulaciones (oferta_id);

-- Caché de explicaciones del LLM. Solo la usa Flask, con la service role.
create table public.explicaciones (
  estudiante_id uuid not null references public.estudiantes (id) on delete cascade,
  oferta_id uuid not null references public.ofertas (id) on delete cascade,
  texto text not null,
  creado_en timestamptz not null default now(),
  primary key (estudiante_id, oferta_id)
);

-- ───────────────── Funciones de apoyo para las políticas ─────────────────
-- security definer: leen las tablas sin pasar por la RLS, para evitar recursión entre políticas.
create function public.mi_rol() returns public.rol
language sql stable security definer set search_path = '' as $$
  select rol from public.perfiles where id = (select auth.uid())
$$;

create function public.es_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select coalesce(public.mi_rol() = 'admin', false)
$$;

create function public.organizacion_verificada() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.organizaciones where id = (select auth.uid()) and verificada)
$$;

-- ¿El estudiante postuló a alguna oferta de la organización que consulta?
-- Recibe texto para servir también a las políticas de storage, donde la carpeta es texto.
create function public.postulo_a_mis_ofertas(p_estudiante text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.postulaciones p
    join public.ofertas o on o.id = p.oferta_id
    where p.estudiante_id::text = p_estudiante and o.organizacion_id = (select auth.uid())
  )
$$;

-- ──────────────────── Alta de usuario → perfil ────────────────────
-- El rol llega en raw_user_meta_data. Nadie puede registrarse como admin.
create function public.crear_perfil_nuevo_usuario() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_rol text := new.raw_user_meta_data ->> 'rol';
begin
  if v_rol is null or v_rol not in ('estudiante', 'organizacion') then
    raise exception 'Rol inválido en el registro: %', coalesce(v_rol, '(vacío)')
      using errcode = '22023';
  end if;
  insert into public.perfiles (id, rol, nombre)
  values (
    new.id,
    v_rol::public.rol,
    coalesce(nullif(trim(new.raw_user_meta_data ->> 'nombre'), ''), split_part(new.email, '@', 1))
  );
  return new;
end
$$;

create trigger al_crear_usuario
  after insert on auth.users
  for each row execute function public.crear_perfil_nuevo_usuario();

-- ──────────────────────── Acciones del admin ────────────────────────
-- Van por RPC porque el admin también usa el rol "authenticated", al que se le quitan
-- los permisos sobre "verificada" y sobre el estado "despublicada".
create function public.admin_verificar_organizacion(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_admin() then
    raise exception 'Solo el admin puede verificar organizaciones' using errcode = '42501';
  end if;
  update public.organizaciones set verificada = true where id = p_id;
end
$$;

create function public.admin_despublicar_oferta(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if not public.es_admin() then
    raise exception 'Solo el admin puede despublicar ofertas' using errcode = '42501';
  end if;
  update public.ofertas set estado = 'despublicada', actualizado_en = now() where id = p_id;
end
$$;

revoke execute on function public.admin_verificar_organizacion(uuid) from public, anon;
revoke execute on function public.admin_despublicar_oferta(uuid) from public, anon;
grant execute on function public.admin_verificar_organizacion(uuid) to authenticated;
grant execute on function public.admin_despublicar_oferta(uuid) to authenticated;

-- ─────────────────────────────── RLS ───────────────────────────────
alter table public.carreras enable row level security;
alter table public.habilidades enable row level security;
alter table public.ubigeos enable row level security;
alter table public.perfiles enable row level security;
alter table public.estudiantes enable row level security;
alter table public.organizaciones enable row level security;
alter table public.ofertas enable row level security;
alter table public.postulaciones enable row level security;
alter table public.explicaciones enable row level security;  -- sin políticas: solo service role

-- Catálogos: lectura pública; se escriben solo por migración.
create policy "catalogo: lectura publica" on public.carreras for select to anon, authenticated using (true);
create policy "catalogo: lectura publica" on public.habilidades for select to anon, authenticated using (true);
create policy "catalogo: lectura publica" on public.ubigeos for select to anon, authenticated using (true);

-- perfiles
create policy "perfiles: leer" on public.perfiles for select to authenticated
  using (id = (select auth.uid()) or public.es_admin() or public.postulo_a_mis_ofertas(id::text));
create policy "perfiles: editar el propio" on public.perfiles for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- estudiantes
create policy "estudiantes: leer" on public.estudiantes for select to authenticated
  using (id = (select auth.uid()) or public.es_admin() or public.postulo_a_mis_ofertas(id::text));
create policy "estudiantes: crear el propio" on public.estudiantes for insert to authenticated
  with check (id = (select auth.uid()) and public.mi_rol() = 'estudiante');
create policy "estudiantes: editar el propio" on public.estudiantes for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- organizaciones
create policy "organizaciones: lectura publica" on public.organizaciones for select to anon, authenticated
  using (true);
create policy "organizaciones: crear la propia" on public.organizaciones for insert to authenticated
  with check (id = (select auth.uid()) and public.mi_rol() = 'organizacion' and not verificada);
create policy "organizaciones: editar la propia" on public.organizaciones for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- ofertas
create policy "ofertas: leer" on public.ofertas for select to anon, authenticated
  using (estado = 'publicada' or organizacion_id = (select auth.uid()) or public.es_admin());
create policy "ofertas: crear" on public.ofertas for insert to authenticated
  with check (
    organizacion_id = (select auth.uid())
    and estado in ('borrador', 'publicada')
    and (estado = 'borrador' or public.organizacion_verificada())
  );
create policy "ofertas: editar las propias" on public.ofertas for update to authenticated
  using (organizacion_id = (select auth.uid()) and estado <> 'despublicada')
  with check (
    organizacion_id = (select auth.uid())
    and estado in ('borrador', 'publicada', 'cerrada')
    and (estado <> 'publicada' or public.organizacion_verificada())
  );
create policy "ofertas: borrar borradores propios" on public.ofertas for delete to authenticated
  using (organizacion_id = (select auth.uid()) and estado = 'borrador');

-- postulaciones
create policy "postulaciones: leer" on public.postulaciones for select to authenticated
  using (
    estudiante_id = (select auth.uid())
    or public.es_admin()
    or exists (select 1 from public.ofertas o where o.id = oferta_id and o.organizacion_id = (select auth.uid()))
  );
create policy "postulaciones: postular" on public.postulaciones for insert to authenticated
  with check (
    estudiante_id = (select auth.uid())
    and estado = 'enviada'
    and exists (select 1 from public.estudiantes e where e.id = estudiante_id and e.cv_path is not null)
    and exists (
      select 1 from public.ofertas o
      where o.id = oferta_id and o.estado = 'publicada' and o.fecha_limite >= current_date
    )
  );
create policy "postulaciones: la organizacion cambia el estado" on public.postulaciones for update to authenticated
  using (exists (select 1 from public.ofertas o where o.id = oferta_id and o.organizacion_id = (select auth.uid())))
  with check (exists (select 1 from public.ofertas o where o.id = oferta_id and o.organizacion_id = (select auth.uid())));

-- ──────────────────────── Permisos por columna ────────────────────────
-- La RLS decide qué filas; estos permisos deciden qué columnas puede escribir el navegador.
revoke insert, update on public.perfiles from anon, authenticated;
grant update (nombre) on public.perfiles to authenticated;

revoke insert, update on public.estudiantes from anon, authenticated;
grant insert (id, carrera, ciclo, habilidades, tipos_buscados, modalidades, ubigeo, bloques, horas_disponibles,
              presentacion, cv_path, cv_texto, consentimiento_cv_en, visible_para_organizaciones)
  on public.estudiantes to authenticated;
grant update (carrera, ciclo, habilidades, tipos_buscados, modalidades, ubigeo, bloques, horas_disponibles,
              presentacion, cv_path, cv_texto, consentimiento_cv_en, visible_para_organizaciones)
  on public.estudiantes to authenticated;

revoke insert, update on public.organizaciones from anon, authenticated;
grant insert (id, nombre, tipo, ruc, descripcion, compromiso_datos_en) on public.organizaciones to authenticated;
grant update (nombre, tipo, ruc, descripcion, compromiso_datos_en) on public.organizaciones to authenticated;

revoke insert, update on public.ofertas from anon, authenticated;
grant insert (organizacion_id, tipo, titulo, actividades, responsabilidades, carreras, ciclo_min,
              habilidades_obligatorias, habilidades_deseables, bloques, horas_semana, fecha_inicio,
              duracion_meses, modalidad, ubigeo, direccion, dias_presenciales, vacantes, fecha_limite,
              subvencion, beneficios, estado)
  on public.ofertas to authenticated;
grant update (tipo, titulo, actividades, responsabilidades, carreras, ciclo_min, habilidades_obligatorias,
              habilidades_deseables, bloques, horas_semana, fecha_inicio, duracion_meses, modalidad, ubigeo,
              direccion, dias_presenciales, vacantes, fecha_limite, subvencion, beneficios, estado, actualizado_en)
  on public.ofertas to authenticated;

revoke insert, update on public.postulaciones from anon, authenticated;
grant insert (estudiante_id, oferta_id) on public.postulaciones to authenticated;
grant update (estado) on public.postulaciones to authenticated;

-- ────────────────────────── Storage: CV ──────────────────────────
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('cvs', 'cvs', false, 2097152, array['application/pdf'])
on conflict (id) do nothing;

create policy "cvs: leer" on storage.objects for select to authenticated
  using (
    bucket_id = 'cvs' and (
      (storage.foldername(name))[1] = (select auth.uid())::text
      or public.postulo_a_mis_ofertas((storage.foldername(name))[1])
      or public.es_admin()
    )
  );
create policy "cvs: subir el propio" on storage.objects for insert to authenticated
  with check (bucket_id = 'cvs' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "cvs: reemplazar el propio" on storage.objects for update to authenticated
  using (bucket_id = 'cvs' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'cvs' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "cvs: borrar el propio" on storage.objects for delete to authenticated
  using (bucket_id = 'cvs' and (storage.foldername(name))[1] = (select auth.uid())::text);
