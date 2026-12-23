-- =============================================================================
-- Permite que un cliente principiante cree SU PROPIO plan de arranque.
-- RLS deja escribir planes solo al coach; esta función (SECURITY DEFINER) crea el
-- plan para el usuario que llama (auth.uid()), nunca para otro. Recibe los días y
-- ejercicios ya calculados por el motor (en el servidor) como JSON.
-- Correr una vez en el SQL Editor.
-- =============================================================================

create or replace function public.crear_plan_para_mi(
  p_split text,
  p_semana int,
  p_semanas_total int,
  p_dias jsonb
) returns uuid
language plpgsql
security definer
set search_path = public, pg_temp
as $$
declare
  v_plan_id uuid;
  v_day jsonb;
  v_wd_id uuid;
  v_ej jsonb;
begin
  if auth.uid() is null then
    raise exception 'sin sesion';
  end if;

  -- Reemplazar planes previos del propio cliente.
  update public.plans set estado = 'archivado'
    where client_id = auth.uid() and estado = 'activo';
  delete from public.plans
    where client_id = auth.uid() and estado = 'borrador';

  insert into public.plans (client_id, split, bloque, semana, semanas_total, estado)
  values (auth.uid(), p_split, 1, p_semana, p_semanas_total, 'activo')
  returning id into v_plan_id;

  for v_day in select * from jsonb_array_elements(coalesce(p_dias, '[]'::jsonb))
  loop
    insert into public.workout_days (plan_id, nombre, orden, tipo, running)
    values (
      v_plan_id,
      v_day->>'nombre',
      coalesce((v_day->>'orden')::int, 0),
      coalesce(v_day->>'tipo', 'fuerza'),
      case
        when v_day->'running' is null or v_day->'running' = 'null'::jsonb then null
        else v_day->'running'
      end
    )
    returning id into v_wd_id;

    for v_ej in select * from jsonb_array_elements(coalesce(v_day->'ejercicios', '[]'::jsonb))
    loop
      insert into public.day_exercises (
        workout_day_id, exercise_id, orden, series_objetivo, rep_min, rep_max,
        rir_objetivo, carga_actual, tecnica_aprobada, bloque, agrupacion, descanso_seg, metodo
      ) values (
        v_wd_id,
        (v_ej->>'exercise_id')::uuid,
        coalesce((v_ej->>'orden')::int, 0),
        coalesce((v_ej->>'series_objetivo')::int, 3),
        coalesce((v_ej->>'rep_min')::int, 8),
        coalesce((v_ej->>'rep_max')::int, 12),
        coalesce((v_ej->>'rir_objetivo')::int, 2),
        case when (v_ej->>'carga_actual') is null then null else (v_ej->>'carga_actual')::numeric end,
        false,
        v_ej->>'bloque',
        v_ej->>'agrupacion',
        case when (v_ej->>'descanso_seg') is null then null else (v_ej->>'descanso_seg')::int end,
        v_ej->>'metodo'
      );
    end loop;
  end loop;

  return v_plan_id;
end;
$$;

grant execute on function public.crear_plan_para_mi(text, int, int, jsonb) to authenticated;
