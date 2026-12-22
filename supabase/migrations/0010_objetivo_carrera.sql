-- =============================================================================
-- Datos de carrera para el objetivo "Correr una carrera".
-- Correr una vez en el SQL Editor.
-- =============================================================================

alter table public.client_details
  add column if not exists carrera_distancia text,  -- '5K' | '10K' | '21K' | '42K'
  add column if not exists carrera_fecha date;
