-- =============================================================================
-- Motivación: foto de referente (cómo quiere estar) + afirmaciones diarias
-- (cambio de identidad). Correr una vez en el SQL Editor.
-- =============================================================================

-- Foto de referente (ruta en el bucket privado 'progreso').
alter table public.client_details
  add column if not exists referente_path text;

-- Afirmaciones del cliente.
create table if not exists public.afirmaciones (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles(id) on delete cascade,
  texto text not null,
  created_at timestamptz not null default now()
);
create index if not exists idx_afirmaciones_client on public.afirmaciones(client_id);

alter table public.afirmaciones enable row level security;
create policy af_select on public.afirmaciones for select
  using (client_id = auth.uid() or public.es_coach_de(client_id));
create policy af_insert on public.afirmaciones for insert
  with check (client_id = auth.uid());
create policy af_delete on public.afirmaciones for delete
  using (client_id = auth.uid());
grant select, insert, update, delete on public.afirmaciones to authenticated;
