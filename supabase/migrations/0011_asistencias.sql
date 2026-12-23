-- =============================================================================
-- Check diario de asistencia: la persona confirma si entrenó cada día.
-- Base para ajustar la progresión según el volumen real (no avanzar si no asistió).
-- Correr una vez en el SQL Editor.
-- =============================================================================

create table if not exists public.asistencias (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles(id) on delete cascade,
  fecha date not null default current_date,
  asistio boolean not null,
  nota text,
  created_at timestamptz not null default now(),
  unique (client_id, fecha)
);

create index if not exists idx_asistencias_client on public.asistencias(client_id);

alter table public.asistencias enable row level security;

create policy asis_select on public.asistencias for select
  using (client_id = auth.uid() or public.es_coach_de(client_id));
create policy asis_insert on public.asistencias for insert
  with check (client_id = auth.uid());
create policy asis_update on public.asistencias for update
  using (client_id = auth.uid()) with check (client_id = auth.uid());

grant select, insert, update, delete on public.asistencias to authenticated;
