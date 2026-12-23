-- =============================================================================
-- Guarda cuántas semanas tiene el plan (para el avance hacia la carrera).
-- Correr una vez en el SQL Editor.
-- =============================================================================

alter table public.plans
  add column if not exists semanas_total int;
