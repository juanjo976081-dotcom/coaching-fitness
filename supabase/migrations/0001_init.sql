-- =============================================================================
-- Coaching Fitness — Esquema inicial (rebanada 2)
-- Pegar COMPLETO en: Supabase -> SQL Editor -> New query -> Run
-- Seguridad por RLS: cada cliente ve solo lo suyo; el coach ve lo de sus clientes.
-- Diseñado para multi-coach; en el MVP opera un solo coach (Juanjo).
-- =============================================================================

-- ---------- Extensiones ----------
create extension if not exists pgcrypto; -- gen_random_uuid()

-- ---------- Tipos (enums) ----------
do $$ begin
  create type rol as enum ('coach', 'cliente');
exception when duplicate_object then null; end $$;

do $$ begin
  create type nivel as enum ('principiante', 'intermedio', 'avanzado');
exception when duplicate_object then null; end $$;

do $$ begin
  create type sexo as enum ('hombre', 'mujer');
exception when duplicate_object then null; end $$;

do $$ begin
  create type fase as enum ('definicion', 'mantenimiento', 'volumen');
exception when duplicate_object then null; end $$;

do $$ begin
  create type tipo_ejercicio as enum ('compuesto', 'accesorio');
exception when duplicate_object then null; end $$;

do $$ begin
  create type tren as enum ('superior', 'inferior');
exception when duplicate_object then null; end $$;

do $$ begin
  create type patron as enum (
    'rodilla_dominante', 'bisagra_cadera', 'empuje_horizontal',
    'empuje_vertical', 'traccion_horizontal', 'traccion_vertical', 'core', 'otro'
  );
exception when duplicate_object then null; end $$;

do $$ begin
  create type estado_plan as enum ('borrador', 'aprobado', 'activo', 'archivado');
exception when duplicate_object then null; end $$;

do $$ begin
  create type tipo_propuesta as enum ('subir', 'mantener', 'sumar_rep', 'bajar');
exception when duplicate_object then null; end $$;

do $$ begin
  create type estado_propuesta as enum ('pendiente', 'aprobada', 'rechazada');
exception when duplicate_object then null; end $$;

do $$ begin
  create type estado_tecnica as enum ('pendiente', 'aprobada', 'a_corregir');
exception when duplicate_object then null; end $$;

-- ---------- Tablas ----------

-- Perfil: 1 fila por usuario de auth. El rol decide coach vs cliente.
create table if not exists profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  rol rol not null default 'cliente',
  nombre text,
  created_at timestamptz not null default now()
);

-- Datos de coaching del cliente (1:1 con un profile de rol 'cliente').
create table if not exists client_details (
  id uuid primary key references profiles(id) on delete cascade,
  coach_id uuid references profiles(id),
  sexo sexo,
  fecha_nacimiento date,
  objetivo text,
  fase fase not null default 'definicion',
  nivel nivel,
  dias_disponibles int,
  equipamiento text,
  lesiones text,
  incrementos jsonb not null default '{"superior":2.5,"inferior":5}',
  created_at timestamptz not null default now()
);

-- Librería de ejercicios. coach_id null = ejercicio global (semilla).
create table if not exists exercises (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid references profiles(id),
  nombre text not null,
  grupo_muscular text,
  musculos_secundarios text,
  patron patron,
  tipo tipo_ejercicio not null,
  tren tren,
  equipamiento text,
  nivel_minimo nivel not null default 'principiante',
  video_url text,            -- placeholder si aún no hay video
  correccion_url text,
  cues text[],               -- 3 a 5 puntos técnicos
  rep_min int,
  rep_max int,
  rir_objetivo int,
  tempo text,
  unilateral boolean not null default false,
  regresion_id uuid references exercises(id),
  progresion_id uuid references exercises(id),
  created_at timestamptz not null default now()
);

-- Testeo inicial.
create table if not exists assessments (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references profiles(id) on delete cascade,
  fecha date not null default current_date,
  mediciones jsonb,          -- edad, peso, estatura, %grasa, medidas, fotos[]
  test_resistencia jsonb,    -- protocolo + resultado
  estado text not null default 'pendiente', -- pendiente | revisado
  nivel_resultado nivel,
  notas_coach text,
  created_at timestamptz not null default now()
);

-- Test de fuerza por patrón (produce la carga inicial de cada ejercicio).
create table if not exists strength_tests (
  id uuid primary key default gen_random_uuid(),
  assessment_id uuid not null references assessments(id) on delete cascade,
  patron patron,
  exercise_id uuid references exercises(id),
  peso numeric,
  reps int,
  rir int
);

-- Plan asignado.
create table if not exists plans (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references profiles(id) on delete cascade,
  split text,
  bloque int not null default 1,
  semana int not null default 1,
  estado estado_plan not null default 'borrador',
  created_at timestamptz not null default now()
);

-- Día de entreno del plan (Push, Pull, Pierna...).
create table if not exists workout_days (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references plans(id) on delete cascade,
  nombre text not null,
  orden int not null default 0
);

-- Ejercicio dentro de un día, con sus objetivos. carga_actual es lo que progresa.
create table if not exists day_exercises (
  id uuid primary key default gen_random_uuid(),
  workout_day_id uuid not null references workout_days(id) on delete cascade,
  exercise_id uuid not null references exercises(id),
  orden int not null default 0,
  series_objetivo int not null default 3,
  rep_min int not null,
  rep_max int not null,
  rir_objetivo int not null,
  carga_actual numeric,
  tecnica_aprobada boolean not null default false,
  notas text
);

-- Sesión registrada por el cliente.
create table if not exists logged_sessions (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references profiles(id) on delete cascade,
  workout_day_id uuid references workout_days(id),
  fecha timestamptz not null default now(),
  notas text
);

-- Cada serie registrada: peso, reps y RIR real.
create table if not exists logged_sets (
  id uuid primary key default gen_random_uuid(),
  logged_session_id uuid not null references logged_sessions(id) on delete cascade,
  day_exercise_id uuid references day_exercises(id),
  nro_serie int not null,
  peso numeric,
  reps int,
  rir int
);

-- Propuesta de progresión (nace 'pendiente'; el coach aprueba/ajusta).
create table if not exists progression_proposals (
  id uuid primary key default gen_random_uuid(),
  logged_session_id uuid not null references logged_sessions(id) on delete cascade,
  day_exercise_id uuid not null references day_exercises(id),
  client_id uuid not null references profiles(id) on delete cascade,
  tipo tipo_propuesta not null,
  carga_actual numeric,
  carga_propuesta numeric,
  rep_objetivo_nuevo int,
  razon text,
  frenos text[],
  estado estado_propuesta not null default 'pendiente',
  ajuste_coach jsonb,
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

-- Mediciones en el tiempo.
create table if not exists measurements (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references profiles(id) on delete cascade,
  fecha date not null default current_date,
  peso numeric,
  grasa_pct numeric,
  cintura numeric,
  cadera numeric,
  pecho numeric,
  brazo numeric,
  muslo numeric,
  fotos text[],
  created_at timestamptz not null default now()
);

-- Revisión de técnica (video del cliente + feedback del coach).
create table if not exists technique_reviews (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references profiles(id) on delete cascade,
  exercise_id uuid not null references exercises(id),
  video_url text,
  estado estado_tecnica not null default 'pendiente',
  feedback_coach text,
  created_at timestamptz not null default now()
);

-- Ajustes configurables por coach (los toggles de la sección 8).
create table if not exists coach_settings (
  coach_id uuid primary key references profiles(id) on delete cascade,
  auto_aprobar boolean not null default false,
  incrementos_carga jsonb not null default '{"superior":2.5,"inferior":5}'
);

-- ---------- Índices ----------
create index if not exists idx_client_details_coach on client_details(coach_id);
create index if not exists idx_exercises_coach on exercises(coach_id);
create index if not exists idx_assessments_client on assessments(client_id);
create index if not exists idx_strength_assessment on strength_tests(assessment_id);
create index if not exists idx_plans_client on plans(client_id);
create index if not exists idx_workout_days_plan on workout_days(plan_id);
create index if not exists idx_day_exercises_day on day_exercises(workout_day_id);
create index if not exists idx_sessions_client on logged_sessions(client_id);
create index if not exists idx_sets_session on logged_sets(logged_session_id);
create index if not exists idx_proposals_client on progression_proposals(client_id);
create index if not exists idx_proposals_estado on progression_proposals(estado);
create index if not exists idx_measurements_client on measurements(client_id);
create index if not exists idx_technique_client on technique_reviews(client_id);

-- ---------- Funciones de ayuda (SECURITY DEFINER para evitar recursión en RLS) ----------
create or replace function public.es_coach()
returns boolean language sql security definer stable set search_path = public, pg_temp as $$
  select exists (select 1 from profiles where id = auth.uid() and rol = 'coach');
$$;

create or replace function public.es_coach_de(cliente uuid)
returns boolean language sql security definer stable set search_path = public, pg_temp as $$
  select exists (select 1 from client_details where id = cliente and coach_id = auth.uid());
$$;

-- Crear el profile automáticamente cuando alguien se registra en auth.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = public, pg_temp as $$
begin
  insert into public.profiles (id, nombre)
  values (new.id, coalesce(new.raw_user_meta_data->>'nombre', new.email));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- RLS ----------
alter table profiles              enable row level security;
alter table client_details        enable row level security;
alter table exercises             enable row level security;
alter table assessments           enable row level security;
alter table strength_tests        enable row level security;
alter table plans                 enable row level security;
alter table workout_days          enable row level security;
alter table day_exercises         enable row level security;
alter table logged_sessions       enable row level security;
alter table logged_sets           enable row level security;
alter table progression_proposals enable row level security;
alter table measurements          enable row level security;
alter table technique_reviews     enable row level security;
alter table coach_settings        enable row level security;

-- profiles: cada uno ve/edita el suyo; el coach ve todos.
create policy profiles_select on profiles for select
  using (id = auth.uid() or public.es_coach());
create policy profiles_update on profiles for update
  using (id = auth.uid()) with check (id = auth.uid());

-- client_details: el cliente y su coach.
create policy cd_select on client_details for select
  using (id = auth.uid() or coach_id = auth.uid());
create policy cd_insert on client_details for insert
  with check (id = auth.uid() or coach_id = auth.uid());
create policy cd_update on client_details for update
  using (id = auth.uid() or coach_id = auth.uid())
  with check (id = auth.uid() or coach_id = auth.uid());

-- exercises: cualquier autenticado puede leer; solo el coach gestiona.
create policy ex_select on exercises for select
  using (auth.role() = 'authenticated');
create policy ex_write on exercises for all
  using (public.es_coach()) with check (public.es_coach());

-- assessments.
create policy as_select on assessments for select
  using (client_id = auth.uid() or public.es_coach_de(client_id));
create policy as_insert on assessments for insert
  with check (client_id = auth.uid() or public.es_coach_de(client_id));
create policy as_update on assessments for update
  using (client_id = auth.uid() or public.es_coach_de(client_id))
  with check (client_id = auth.uid() or public.es_coach_de(client_id));

-- strength_tests (vía assessment).
create policy st_all on strength_tests for all
  using (exists (select 1 from assessments a where a.id = assessment_id
    and (a.client_id = auth.uid() or public.es_coach_de(a.client_id))))
  with check (exists (select 1 from assessments a where a.id = assessment_id
    and (a.client_id = auth.uid() or public.es_coach_de(a.client_id))));

-- plans: cliente lee; coach gestiona.
create policy pl_select on plans for select
  using (client_id = auth.uid() or public.es_coach_de(client_id));
create policy pl_write on plans for all
  using (public.es_coach_de(client_id)) with check (public.es_coach_de(client_id));

-- workout_days (vía plan).
create policy wd_select on workout_days for select
  using (exists (select 1 from plans p where p.id = plan_id
    and (p.client_id = auth.uid() or public.es_coach_de(p.client_id))));
create policy wd_write on workout_days for all
  using (exists (select 1 from plans p where p.id = plan_id and public.es_coach_de(p.client_id)))
  with check (exists (select 1 from plans p where p.id = plan_id and public.es_coach_de(p.client_id)));

-- day_exercises (vía workout_day -> plan).
create policy de_select on day_exercises for select
  using (exists (select 1 from workout_days wd join plans p on p.id = wd.plan_id
    where wd.id = workout_day_id and (p.client_id = auth.uid() or public.es_coach_de(p.client_id))));
create policy de_write on day_exercises for all
  using (exists (select 1 from workout_days wd join plans p on p.id = wd.plan_id
    where wd.id = workout_day_id and public.es_coach_de(p.client_id)))
  with check (exists (select 1 from workout_days wd join plans p on p.id = wd.plan_id
    where wd.id = workout_day_id and public.es_coach_de(p.client_id)));

-- logged_sessions: el cliente registra lo suyo; el coach lo ve.
create policy ls_select on logged_sessions for select
  using (client_id = auth.uid() or public.es_coach_de(client_id));
create policy ls_insert on logged_sessions for insert
  with check (client_id = auth.uid());
create policy ls_update on logged_sessions for update
  using (client_id = auth.uid() or public.es_coach_de(client_id))
  with check (client_id = auth.uid() or public.es_coach_de(client_id));

-- logged_sets (vía sesión).
create policy lset_all on logged_sets for all
  using (exists (select 1 from logged_sessions s where s.id = logged_session_id
    and (s.client_id = auth.uid() or public.es_coach_de(s.client_id))))
  with check (exists (select 1 from logged_sessions s where s.id = logged_session_id
    and (s.client_id = auth.uid() or public.es_coach_de(s.client_id))));

-- progression_proposals: el cliente solo puede crear 'pendiente' sobre sí mismo; solo el coach aprueba.
create policy pp_select on progression_proposals for select
  using (client_id = auth.uid() or public.es_coach_de(client_id));
create policy pp_insert on progression_proposals for insert
  with check ((client_id = auth.uid() and estado = 'pendiente') or public.es_coach_de(client_id));
create policy pp_update on progression_proposals for update
  using (public.es_coach_de(client_id)) with check (public.es_coach_de(client_id));

-- measurements.
create policy me_all on measurements for all
  using (client_id = auth.uid() or public.es_coach_de(client_id))
  with check (client_id = auth.uid() or public.es_coach_de(client_id));

-- technique_reviews: el cliente sube video; el coach aprueba/comenta.
create policy tr_select on technique_reviews for select
  using (client_id = auth.uid() or public.es_coach_de(client_id));
create policy tr_insert on technique_reviews for insert
  with check (client_id = auth.uid() or public.es_coach_de(client_id));
create policy tr_update on technique_reviews for update
  using (public.es_coach_de(client_id)) with check (public.es_coach_de(client_id));

-- coach_settings: solo el coach dueño.
create policy cs_all on coach_settings for all
  using (coach_id = auth.uid()) with check (coach_id = auth.uid());

-- =============================================================================
-- FIN del esquema. Después de correrlo, registrás tu cuenta en la app y
-- corrés el 0002 para marcarte como coach.
-- =============================================================================
