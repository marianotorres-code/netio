-- Netio · Paso 3: habilidad de MENSAJES
-- Ejecutar en Supabase > SQL Editor.
-- RLS activado y SIN políticas: anon/authenticated no pueden leer ni escribir nada.
-- Solo el servidor (SUPABASE_SERVICE_ROLE_KEY, que se salta RLS) tiene acceso.

create extension if not exists pgcrypto;

-- Personas a las que se les puede mandar mensajes.
create table if not exists public.contactos (
  id               uuid primary key default gen_random_uuid(),
  nombre           text not null,
  relacion         text,               -- "hija", "hijo", "nieto", "doctora"...
  telegram_chat_id text not null,      -- chat_id del familiar con el bot
  creado_en        timestamptz not null default now()
);

-- Acciones que el guardián preparó y esperan un "sí".
create table if not exists public.confirmaciones_pendientes (
  id           uuid primary key default gen_random_uuid(),
  sesion_id    text not null,
  tipo         text not null default 'mensaje' check (tipo in ('mensaje')),
  contacto_id  uuid not null references public.contactos(id) on delete cascade,
  texto        text not null check (char_length(texto) between 1 and 1000),
  resumen      text not null,
  estado       text not null default 'pendiente'
               check (estado in ('pendiente', 'procesando', 'enviada', 'cancelada', 'error')),
  creada_en    timestamptz not null default now(),
  expira_en    timestamptz not null default now() + interval '10 minutes',
  resuelta_en  timestamptz
);

create index if not exists confirmaciones_sesion_idx
  on public.confirmaciones_pendientes (sesion_id, estado);

-- Bitácora de lo que Netio hizo (para el resumen a la familia).
create table if not exists public.actividad (
  id          uuid primary key default gen_random_uuid(),
  sesion_id   text not null,
  tipo        text not null check (tipo in ('mensaje', 'recordatorio', 'explicacion')),
  detalle     text not null,
  contacto_id uuid references public.contactos(id) on delete set null,
  creada_en   timestamptz not null default now()
);

create index if not exists actividad_sesion_idx
  on public.actividad (sesion_id, creada_en desc);

alter table public.contactos                 enable row level security;
alter table public.confirmaciones_pendientes enable row level security;
alter table public.actividad                 enable row level security;

-- Cinturón y tirantes: quitar permisos directos a los roles públicos.
revoke all on public.contactos, public.confirmaciones_pendientes, public.actividad from anon, authenticated;

-- Ejemplo (cámbialo por el chat_id real de tu familiar y descoméntalo):
-- insert into public.contactos (nombre, relacion, telegram_chat_id)
-- values ('Ana', 'hija', '123456789');
