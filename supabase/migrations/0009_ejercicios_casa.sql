-- =============================================================================
-- Ejercicios de CASA: mancuernas y peso corporal. Dan sustitutos por patrón
-- para que el plan se adapte a quien no tiene gimnasio. coach_id NULL = base.
-- Correr una vez en el SQL Editor. Después "Regenerar" planes de clientes de casa.
-- =============================================================================

insert into public.exercises
  (coach_id, nombre, grupo_muscular, patron, tipo, tren, equipamiento, nivel_minimo, rep_min, rep_max, rir_objetivo, unilateral, cues)
values
-- ---------- MANCUERNAS ----------
(null, 'Sentadilla goblet con mancuerna', 'Cuádriceps, glúteo', 'rodilla_dominante', 'compuesto', 'inferior', 'Mancuerna', 'principiante', 8, 15, 2, false,
  array['Mancuerna al pecho','Baja con el pecho arriba','Rodillas en línea con los pies','Empuja con el talón']),
(null, 'Peso muerto rumano con mancuernas', 'Isquios, glúteo', 'bisagra_cadera', 'compuesto', 'inferior', 'Mancuerna', 'principiante', 8, 12, 2, false,
  array['Cadera atrás','Mancuernas pegadas a las piernas','Espalda neutra','Siente el isquio']),
(null, 'Hip thrust con mancuerna', 'Glúteo', 'bisagra_cadera', 'compuesto', 'inferior', 'Mancuerna', 'principiante', 10, 15, 2, false,
  array['Espalda alta en el sofá/banco','Mancuerna sobre la cadera','Empuja con el talón','Aprieta el glúteo arriba']),
(null, 'Remo con mancuerna', 'Espalda', 'traccion_horizontal', 'compuesto', 'superior', 'Mancuerna', 'principiante', 8, 12, 2, true,
  array['Tronco inclinado, espalda neutra','Lleva el codo atrás','Aprieta la escápula','Control en la bajada']),
(null, 'Pull-over con mancuerna', 'Dorsal', 'traccion_vertical', 'accesorio', 'superior', 'Mancuerna', 'principiante', 12, 15, 1, false,
  array['Acostado, brazos casi rectos','Lleva la mancuerna atrás de la cabeza','Siente el dorsal','No arquees la lumbar']),
(null, 'Curl de bíceps con mancuernas', 'Bíceps', 'otro', 'accesorio', 'superior', 'Mancuerna', 'principiante', 10, 15, 1, false,
  array['Codos pegados','Sube sin balanceo','Aprieta arriba','Baja controlando']),
(null, 'Patada de tríceps con mancuerna', 'Tríceps', 'otro', 'accesorio', 'superior', 'Mancuerna', 'principiante', 12, 15, 1, true,
  array['Codo alto y fijo','Estira el brazo atrás','Aprieta el tríceps','Control en la vuelta']),
-- ---------- PESO CORPORAL ----------
(null, 'Sentadilla libre', 'Cuádriceps, glúteo', 'rodilla_dominante', 'compuesto', 'inferior', 'Peso corporal', 'principiante', 12, 20, 2, false,
  array['Pies al ancho de hombros','Baja con el pecho arriba','Rodillas hacia afuera','Profundidad cómoda']),
(null, 'Sentadilla búlgara a peso corporal', 'Cuádriceps, glúteo', 'rodilla_dominante', 'compuesto', 'inferior', 'Peso corporal', 'principiante', 10, 15, 2, true,
  array['Pie de atrás elevado','Baja recto','Rodilla delantera estable','Empuja con el talón']),
(null, 'Zancadas a peso corporal', 'Cuádriceps, glúteo', 'rodilla_dominante', 'accesorio', 'inferior', 'Peso corporal', 'principiante', 12, 20, 1, true,
  array['Paso largo','Baja la rodilla de atrás','Tronco erguido','Empuja con el talón de adelante']),
(null, 'Peso muerto rumano a una pierna', 'Isquios, glúteo', 'bisagra_cadera', 'compuesto', 'inferior', 'Peso corporal', 'intermedio', 10, 15, 2, true,
  array['Cadera atrás, una pierna','Espalda neutra','Baja controlado','Aprieta el glúteo al subir']),
(null, 'Flexiones', 'Pecho, tríceps', 'empuje_horizontal', 'compuesto', 'superior', 'Peso corporal', 'principiante', 8, 20, 2, false,
  array['Cuerpo en línea','Codos ~45°','Baja el pecho al piso','Aprieta glúteo y abdomen']),
(null, 'Flexiones inclinadas', 'Pecho, tríceps', 'empuje_horizontal', 'accesorio', 'superior', 'Peso corporal', 'principiante', 10, 20, 1, false,
  array['Manos en una superficie elevada','Cuerpo en línea','Baja controlado','Regresión más fácil de la flexión']),
(null, 'Flexiones pica', 'Hombro', 'empuje_vertical', 'compuesto', 'superior', 'Peso corporal', 'intermedio', 8, 15, 2, false,
  array['Cadera arriba (forma de pica)','Baja la cabeza entre las manos','Empuja hacia arriba','Trabaja el hombro']),
(null, 'Remo invertido', 'Espalda', 'traccion_horizontal', 'compuesto', 'superior', 'Peso corporal', 'principiante', 8, 15, 2, false,
  array['Bajo una mesa firme o barra baja','Cuerpo en línea','Lleva el pecho a la barra','Aprieta la espalda']),
(null, 'Fondos de tríceps en banco', 'Tríceps', 'otro', 'accesorio', 'superior', 'Peso corporal', 'principiante', 10, 20, 1, false,
  array['Manos en el borde del banco/silla','Baja con los codos atrás','Sube estirando','No encojas los hombros']),
(null, 'Elevación de gemelos a una pierna', 'Pantorrilla', 'otro', 'accesorio', 'inferior', 'Peso corporal', 'principiante', 12, 20, 1, true,
  array['Punta del pie en un escalón','Sube lo máximo','Pausa arriba','Baja estirando el gemelo']);

-- Verificación.
select equipamiento, count(*) from public.exercises where coach_id is null group by equipamiento order by 1;
