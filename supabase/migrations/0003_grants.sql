-- =============================================================================
-- Permisos base (GRANT) para el rol 'authenticated'.
-- La RLS ya controla QUÉ filas ve cada quién; esto da el permiso de tabla.
-- Correr una vez en el SQL Editor.
-- =============================================================================

grant usage on schema public to authenticated;

grant select, insert, update, delete
  on all tables in schema public to authenticated;

-- Que las tablas futuras también queden habilitadas automáticamente.
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
