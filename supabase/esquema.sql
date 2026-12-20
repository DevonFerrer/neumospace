-- =====================================================================
-- NeumoSpace — base de datos en Supabase
-- Cómo usarlo: Supabase → SQL Editor → New query → pega todo → Run.
-- Se puede ejecutar más de una vez sin romper nada.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1) Perfil de cada estudiante (se crea solo al registrarse)
-- ---------------------------------------------------------------------
create table if not exists public.perfiles (
  id         uuid primary key references auth.users (id) on delete cascade,
  nombre     text,
  correo     text,
  creado_en  timestamptz not null default now()
);

alter table public.perfiles enable row level security;

drop policy if exists "Cada estudiante ve su perfil" on public.perfiles;
create policy "Cada estudiante ve su perfil" on public.perfiles
  for select to authenticated using ((select auth.uid()) = id);

-- Copia nombre y correo de auth.users a perfiles cuando alguien crea su cuenta
create or replace function public.crear_perfil()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.perfiles (id, nombre, correo)
  values (
    new.id,
    -- con correo usamos «nombre»; Google trae full_name/name y GitHub name/user_name
    coalesce(new.raw_user_meta_data ->> 'nombre', new.raw_user_meta_data ->> 'full_name',
             new.raw_user_meta_data ->> 'name', new.raw_user_meta_data ->> 'user_name'),
    new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;
-- Solo la usa el trigger: nadie puede llamarla desde la API
revoke execute on function public.crear_perfil() from public, anon, authenticated;

drop trigger if exists al_crear_usuario on auth.users;
create trigger al_crear_usuario
  after insert on auth.users
  for each row execute procedure public.crear_perfil();

-- ---------------------------------------------------------------------
-- 2) Notas de la autoevaluación (un registro por intento)
-- ---------------------------------------------------------------------
create table if not exists public.evaluaciones (
  id            bigint generated always as identity primary key,
  user_id       uuid not null default auth.uid() references auth.users (id) on delete cascade,
  nota          numeric(4,1) not null check (nota between 0 and 20),
  correctas     int not null check (correctas >= 0),
  total         int not null check (total > 0 and correctas <= total),
  duracion_seg  int check (duracion_seg >= 0),
  detalle       jsonb not null default '[]'::jsonb,   -- cada pregunta, la respuesta elegida y si acertó
  creado_en     timestamptz not null default now()
);

create index if not exists evaluaciones_usuario_fecha on public.evaluaciones (user_id, creado_en desc);

alter table public.evaluaciones enable row level security;

-- Cada estudiante solo puede ver y guardar SUS notas (no puede editarlas ni borrarlas)
drop policy if exists "Ver mis evaluaciones" on public.evaluaciones;
create policy "Ver mis evaluaciones" on public.evaluaciones
  for select to authenticated using ((select auth.uid()) = user_id);

drop policy if exists "Guardar mis evaluaciones" on public.evaluaciones;
create policy "Guardar mis evaluaciones" on public.evaluaciones
  for insert to authenticated with check ((select auth.uid()) = user_id);

-- ---------------------------------------------------------------------
-- 3) Vista para el docente: notas con nombre y correo
--    En el SQL Editor (como administrador) muestra a todos los estudiantes;
--    desde la página web cada estudiante solo vería sus propias filas.
-- ---------------------------------------------------------------------
create or replace view public.notas_estudiantes
with (security_invoker = on) as
select p.nombre,
       p.correo,
       e.nota,
       e.correctas,
       e.total,
       e.duracion_seg,
       e.creado_en
from public.evaluaciones e
join public.perfiles p on p.id = e.user_id
order by e.creado_en desc;

-- Ejemplos para el docente (SQL Editor):
--   select * from public.notas_estudiantes;
--   select nombre, correo, max(nota) as mejor, round(avg(nota),1) as promedio, count(*) as intentos
--   from public.notas_estudiantes group by nombre, correo order by mejor desc;
