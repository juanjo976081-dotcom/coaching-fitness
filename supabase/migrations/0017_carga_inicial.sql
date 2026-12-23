-- =============================================================================
-- Carga inicial del cliente principiante: puede fijar el peso de arranque de un
-- ejercicio SOLO la primera vez (cuando todavía está vacío). No pisa el progreso
-- que el coach aprueba (si ya hay carga, no hace nada). SECURITY DEFINER porque
-- el cliente no tiene permiso directo de escritura sobre day_exercises.
-- Correr una vez en el SQL Editor.
-- =============================================================================

create or replace function public.fijar_carga_inicial(p_day_exercise_id uuid, p_peso numeric)
returns void
language plpgsql
security definer
set search_path = public, pg_temp
as $$
begin
  update public.day_exercises de
  set carga_actual = p_peso
  from public.workout_days wd
  join public.plans p on p.id = wd.plan_id
  where de.id = p_day_exercise_id
    and de.workout_day_id = wd.id
    and p.client_id = auth.uid()      -- solo sobre su propio plan
    and de.carga_actual is null       -- solo la primera vez; no pisa progreso aprobado
    and p_peso is not null
    and p_peso > 0;
end;
$$;

grant execute on function public.fijar_carga_inicial(uuid, numeric) to authenticated;
