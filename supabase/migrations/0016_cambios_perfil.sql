-- =============================================================================
-- "Mis datos": el cliente puede PEDIR cambios en su perfil (objetivo, días,
-- equipo, lesiones) y el coach los aprueba (igual que las propuestas de carga).
-- Las medidas (tabla measurements) ya existen y las edita el cliente libre:
-- acá solo reforzamos esta tabla nueva. Correr una vez en el SQL Editor.
-- =============================================================================

create table if not exists public.cambios_perfil (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles(id) on delete cascade,
  objetivo text,
  dias_disponibles int,
  equipamiento text,
  carrera_distancia text,
  carrera_fecha date,
  lesiones text,
  motivo text,
  estado estado_propuesta not null default 'pendiente', -- pendiente | aprobada | rechazada
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);
create index if not exists idx_cambios_perfil_client on public.cambios_perfil(client_id);
create index if not exists idx_cambios_perfil_estado on public.cambios_perfil(estado);

alter table public.cambios_perfil enable row level security;

-- El cliente ve lo suyo; su coach también.
create policy cp_select on public.cambios_perfil for select
  using (client_id = auth.uid() or public.es_coach_de(client_id));
-- El cliente solo puede crear solicitudes 'pendiente' sobre sí mismo.
create policy cp_insert on public.cambios_perfil for insert
  with check (client_id = auth.uid() and estado = 'pendiente');
-- Solo el coach aprueba/rechaza (cambia el estado).
create policy cp_update on public.cambios_perfil for update
  using (public.es_coach_de(client_id)) with check (public.es_coach_de(client_id));
-- El cliente puede cancelar su propia solicitud mientras siga pendiente.
create policy cp_delete on public.cambios_perfil for delete
  using (client_id = auth.uid() and estado = 'pendiente');

grant select, insert, update, delete on public.cambios_perfil to authenticated;
