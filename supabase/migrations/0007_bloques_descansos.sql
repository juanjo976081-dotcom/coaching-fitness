-- =============================================================================
-- Agrega a day_exercises: bloque (A, B, C1, C2...), agrupación (solo/biserie),
-- descanso en segundos y método (ej. cluster). Correr una vez en el SQL Editor.
-- Después, en el panel del coach, "Regenerar" el plan para que tome estos campos.
-- =============================================================================

alter table public.day_exercises
  add column if not exists bloque text,
  add column if not exists agrupacion text,
  add column if not exists descanso_seg int,
  add column if not exists metodo text;
