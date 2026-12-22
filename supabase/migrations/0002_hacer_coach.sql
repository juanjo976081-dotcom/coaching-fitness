-- =============================================================================
-- Dejar TU cuenta lista como COACH (correr DESPUÉS de registrarte en la app).
--
-- PASOS:
--   1) Registrate en la app (pantalla "Crear cuenta") con tu correo real.
--   2) Cambiá las DOS veces 'TU_CORREO_AQUI' por ese mismo correo.
--   3) Corré este script en el SQL Editor.
--
-- Esto confirma tu correo (para no esperar el email) y te marca como coach.
-- Los clientes reales SÍ confirmarán por correo normalmente.
-- =============================================================================

-- 1) Confirmar el correo de tu cuenta (solo para tu setup).
update auth.users
set email_confirmed_at = now()
where email = 'TU_CORREO_AQUI'
  and email_confirmed_at is null;

-- 2) Marcarte como coach.
update public.profiles
set rol = 'coach'
where id = (select id from auth.users where email = 'TU_CORREO_AQUI');

-- 3) Crear tus ajustes de coach (toggles del motor).
insert into public.coach_settings (coach_id)
select id from auth.users where email = 'TU_CORREO_AQUI'
on conflict (coach_id) do nothing;

-- Verificación: debe salir tu fila con rol = coach.
select p.id, p.nombre, p.rol
from public.profiles p
join auth.users u on u.id = p.id
where u.email = 'TU_CORREO_AQUI';
