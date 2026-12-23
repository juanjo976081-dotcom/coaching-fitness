-- =============================================================================
-- Fotos de progreso mensuales (frente, lado, espalda) + consentimiento de imagen.
-- Correr una vez en el SQL Editor.
-- =============================================================================

-- Consentimiento de imagen (en el onboarding).
alter table public.client_details
  add column if not exists acepto_imagen boolean,
  add column if not exists fecha_acepto date;

-- Registro de las fotos del mes (guarda las rutas en el bucket 'progreso').
create table if not exists public.fotos_progreso (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.profiles(id) on delete cascade,
  mes text not null, -- 'YYYY-MM'
  frente_path text,
  lado_path text,
  espalda_path text,
  created_at timestamptz not null default now(),
  unique (client_id, mes)
);
create index if not exists idx_fotos_client on public.fotos_progreso(client_id);

alter table public.fotos_progreso enable row level security;
create policy fp_select on public.fotos_progreso for select
  using (client_id = auth.uid() or public.es_coach_de(client_id));
create policy fp_insert on public.fotos_progreso for insert
  with check (client_id = auth.uid());
create policy fp_update on public.fotos_progreso for update
  using (client_id = auth.uid()) with check (client_id = auth.uid());
grant select, insert, update, delete on public.fotos_progreso to authenticated;

-- Bucket privado para las fotos.
insert into storage.buckets (id, name, public)
values ('progreso', 'progreso', false)
on conflict (id) do nothing;

-- Políticas de Storage: cada cliente en su carpeta ({uid}/...); el coach ve las de sus clientes.
create policy "progreso cliente lee" on storage.objects for select to authenticated
  using (bucket_id = 'progreso' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "progreso cliente sube" on storage.objects for insert to authenticated
  with check (bucket_id = 'progreso' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "progreso cliente actualiza" on storage.objects for update to authenticated
  using (bucket_id = 'progreso' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "progreso coach ve" on storage.objects for select to authenticated
  using (bucket_id = 'progreso' and public.es_coach_de(((storage.foldername(name))[1])::uuid));
