-- Netio · Tope de turnos por hora (protege el presupuesto del modelo en la demo pública)
-- Ejecutar en Supabase > SQL Editor, después de 0001_mensajes.sql.

create table if not exists public.turnos (
  id        bigint generated always as identity primary key,
  sesion_id text not null,
  creado_en timestamptz not null default now()
);

create index if not exists turnos_sesion_idx on public.turnos (sesion_id, creado_en);
create index if not exists turnos_creado_idx on public.turnos (creado_en);

alter table public.turnos enable row level security;
revoke all on public.turnos from anon, authenticated;

-- Cuenta los turnos de la última hora y, si hay cupo, registra uno nuevo.
-- Devuelve 'ok', 'sesion' (tope por sesión alcanzado) o 'global' (tope total alcanzado).
create or replace function public.registrar_turno(
  p_sesion_id   text,
  p_tope_sesion int,
  p_tope_global int
) returns text
language plpgsql
set search_path = public
as $$
declare
  n_sesion int;
  n_global int;
begin
  -- Limpieza: no necesitamos más de 2 horas de historia.
  delete from turnos where creado_en < now() - interval '2 hours';

  select count(*) into n_sesion
    from turnos
   where sesion_id = p_sesion_id and creado_en > now() - interval '1 hour';
  if n_sesion >= p_tope_sesion then
    return 'sesion';
  end if;

  select count(*) into n_global
    from turnos
   where creado_en > now() - interval '1 hour';
  if n_global >= p_tope_global then
    return 'global';
  end if;

  insert into turnos (sesion_id) values (p_sesion_id);
  return 'ok';
end;
$$;

-- Solo el servidor (service role) puede llamarla.
revoke execute on function public.registrar_turno(text, int, int) from public, anon, authenticated;
grant execute on function public.registrar_turno(text, int, int) to service_role;
