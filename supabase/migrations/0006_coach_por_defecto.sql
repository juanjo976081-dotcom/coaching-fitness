-- =============================================================================
-- Función para asignar cada cliente nuevo al coach por defecto (el MVP tiene uno).
-- SECURITY DEFINER para que un cliente pueda obtener el id del coach sin poder
-- leer su perfil por RLS. Correr una vez en el SQL Editor.
-- =============================================================================

create or replace function public.coach_por_defecto()
returns uuid
language sql
security definer
stable
set search_path = public, pg_temp
as $$
  select id from public.profiles where rol = 'coach' order by created_at limit 1;
$$;

grant execute on function public.coach_por_defecto() to authenticated;
