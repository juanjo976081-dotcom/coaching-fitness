-- =============================================================================
-- Permite que un día del plan sea de RUNNING (además de fuerza).
-- 'tipo' = 'fuerza' | 'running'. 'running' guarda la sesión por fases (jsonb).
-- Correr una vez en el SQL Editor. Después "Regenerar" el plan en el panel.
-- =============================================================================

alter table public.workout_days
  add column if not exists tipo text not null default 'fuerza',
  add column if not exists running jsonb;
