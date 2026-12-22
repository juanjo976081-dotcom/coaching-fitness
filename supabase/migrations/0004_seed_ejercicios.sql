-- =============================================================================
-- Semilla de la librería base de ejercicios (propuesta — editable).
-- coach_id NULL = ejercicio global/base. Correr UNA vez en el SQL Editor.
-- (Para re-sembrar desde cero, descomentá el delete de abajo, siempre que
--  ningún plan use todavía estos ejercicios.)
-- =============================================================================

-- delete from public.exercises where coach_id is null;

insert into public.exercises
  (coach_id, nombre, grupo_muscular, patron, tipo, tren, equipamiento, nivel_minimo, rep_min, rep_max, rir_objetivo, unilateral, cues)
values
-- ---------- COMPUESTOS (trabajo principal, ~6-12 reps @ RIR 2) ----------
(null, 'Sentadilla con barra', 'Cuádriceps, glúteo', 'rodilla_dominante', 'compuesto', 'inferior', 'Barra', 'principiante', 6, 10, 2, false,
  array['Pies al ancho de hombros','Baja con el pecho arriba y espalda neutra','Rodillas en línea con los pies','Profundidad cómoda, sin perder la lumbar']),
(null, 'Prensa de pierna', 'Cuádriceps, glúteo', 'rodilla_dominante', 'compuesto', 'inferior', 'Máquina', 'principiante', 10, 12, 2, false,
  array['Pies a la altura de los hombros','Baja hasta ~90°','No despegues la cadera del respaldo','No bloquees las rodillas de golpe']),
(null, 'Sentadilla búlgara', 'Cuádriceps, glúteo', 'rodilla_dominante', 'compuesto', 'inferior', 'Mancuerna', 'intermedio', 8, 12, 2, true,
  array['Pie de atrás sobre el banco','Baja recto, tronco firme','Rodilla delantera estable','Empuja con el talón de adelante']),
(null, 'Peso muerto rumano', 'Isquios, glúteo', 'bisagra_cadera', 'compuesto', 'inferior', 'Barra', 'principiante', 6, 10, 2, false,
  array['Lleva la cadera hacia atrás','Barra pegada a las piernas','Espalda neutra, no redondear','Siente el estiramiento del isquio']),
(null, 'Peso muerto convencional', 'Espalda, isquios, glúteo', 'bisagra_cadera', 'compuesto', 'inferior', 'Barra', 'intermedio', 5, 8, 2, false,
  array['Barra sobre el medio del pie','Espalda neutra, pecho arriba','Empuja el piso con los pies','Cadera y pecho suben juntos']),
(null, 'Hip thrust', 'Glúteo', 'bisagra_cadera', 'compuesto', 'inferior', 'Barra', 'principiante', 8, 12, 2, false,
  array['Espalda alta apoyada en el banco','Mentón metido','Empuja con el talón','Aprieta el glúteo arriba, sin arquear la lumbar']),
(null, 'Press de banca', 'Pecho, tríceps', 'empuje_horizontal', 'compuesto', 'superior', 'Barra', 'principiante', 6, 10, 2, false,
  array['Escápulas juntas y abajo','Barra a la línea del pecho','Codos ~45°','Empuja sin rebotar']),
(null, 'Press inclinado con mancuernas', 'Pecho superior, tríceps', 'empuje_horizontal', 'compuesto', 'superior', 'Mancuerna', 'principiante', 8, 12, 2, false,
  array['Banco ~30°','Codos ~45°','Baja a la clavícula','Sube sin chocar las mancuernas']),
(null, 'Press militar de pie', 'Hombro, tríceps', 'empuje_vertical', 'compuesto', 'superior', 'Barra', 'intermedio', 6, 10, 2, false,
  array['Glúteo y core firmes','Barra desde el mentón','Sube sin arquear la lumbar','Bloquea arriba']),
(null, 'Press de hombro con mancuernas', 'Hombro', 'empuje_vertical', 'compuesto', 'superior', 'Mancuerna', 'principiante', 8, 12, 2, false,
  array['Sentado con respaldo','Codos bajo las muñecas','Sube hasta casi juntar','Controla la bajada']),
(null, 'Dominadas', 'Espalda (dorsal)', 'traccion_vertical', 'compuesto', 'superior', 'Peso corporal', 'avanzado', 5, 10, 2, false,
  array['Agarre algo más ancho que hombros','Lleva el pecho a la barra','Baja con control hasta estirar','Sin balanceo']),
(null, 'Jalón al pecho', 'Espalda (dorsal)', 'traccion_vertical', 'compuesto', 'superior', 'Polea', 'principiante', 8, 12, 2, false,
  array['Pecho arriba','Lleva los codos abajo y atrás','No te balancees','Aprieta la espalda abajo']),
(null, 'Remo con barra', 'Espalda', 'traccion_horizontal', 'compuesto', 'superior', 'Barra', 'intermedio', 8, 12, 2, false,
  array['Tronco ~45°, espalda neutra','Lleva la barra al ombligo','Aprieta las escápulas','Sin tirón lumbar']),
(null, 'Remo en máquina', 'Espalda', 'traccion_horizontal', 'compuesto', 'superior', 'Máquina', 'principiante', 10, 12, 2, false,
  array['Pecho contra el apoyo','Tira con los codos','Junta las escápulas','Control en la vuelta']),
-- ---------- ACCESORIOS (aislamiento, ~10-15 reps @ RIR 1) ----------
(null, 'Zancadas caminando', 'Cuádriceps, glúteo', 'rodilla_dominante', 'accesorio', 'inferior', 'Mancuerna', 'principiante', 10, 12, 1, true,
  array['Paso largo','Baja la rodilla de atrás','Tronco erguido','Empuja con el talón de adelante']),
(null, 'Curl femoral tumbado', 'Isquios', 'bisagra_cadera', 'accesorio', 'inferior', 'Máquina', 'principiante', 10, 15, 1, false,
  array['Cadera pegada al banco','Flexiona con control','Aprieta arriba','Baja lento']),
(null, 'Extensión de cuádriceps', 'Cuádriceps', 'rodilla_dominante', 'accesorio', 'inferior', 'Máquina', 'principiante', 12, 15, 1, false,
  array['Espalda apoyada','Estira sin bloquear brusco','Aprieta arriba 1 seg','Baja con control']),
(null, 'Puente de glúteo en suelo', 'Glúteo', 'bisagra_cadera', 'accesorio', 'inferior', 'Peso corporal', 'principiante', 12, 15, 1, false,
  array['Talones cerca del glúteo','Empuja con el talón','Aprieta arriba','No arquees la lumbar']),
(null, 'Patada de glúteo en polea', 'Glúteo', 'bisagra_cadera', 'accesorio', 'inferior', 'Polea', 'principiante', 12, 15, 1, true,
  array['Lleva el talón atrás y arriba','Aprieta el glúteo','No arquees la lumbar','Una pierna a la vez']),
(null, 'Abducción de cadera en máquina', 'Glúteo medio', 'otro', 'accesorio', 'inferior', 'Máquina', 'principiante', 12, 15, 1, false,
  array['Tronco quieto','Abre con control','Aprieta afuera','Vuelve despacio']),
(null, 'Elevación de gemelos', 'Pantorrilla', 'otro', 'accesorio', 'inferior', 'Máquina', 'principiante', 12, 15, 1, false,
  array['Rango completo','Sube hasta la punta','Pausa arriba','Baja estirando el gemelo']),
(null, 'Aperturas en pec deck', 'Pecho', 'empuje_horizontal', 'accesorio', 'superior', 'Máquina', 'principiante', 12, 15, 1, false,
  array['Codos ligeramente flexionados','Junta al centro','Aprieta el pecho','Abre con control']),
(null, 'Elevaciones laterales', 'Hombro (lateral)', 'otro', 'accesorio', 'superior', 'Mancuerna', 'principiante', 12, 15, 1, false,
  array['Codos semiflexionados','Sube a la altura del hombro','Sin impulso','Baja lento']),
(null, 'Face pull', 'Deltoide posterior', 'traccion_horizontal', 'accesorio', 'superior', 'Polea', 'principiante', 12, 15, 1, false,
  array['Cuerda a la altura de la cara','Codos altos y atrás','Aprieta la parte alta de la espalda','Control en la vuelta']),
(null, 'Pull-over en polea', 'Dorsal', 'traccion_vertical', 'accesorio', 'superior', 'Polea', 'principiante', 12, 15, 1, false,
  array['Brazos casi rectos','Lleva la barra hacia los muslos','Siente el dorsal','Control en la vuelta']),
(null, 'Curl de bíceps con barra', 'Bíceps', 'otro', 'accesorio', 'superior', 'Barra', 'principiante', 10, 15, 1, false,
  array['Codos pegados al cuerpo','Sube sin balanceo','Aprieta arriba','Baja controlando']),
(null, 'Curl martillo', 'Bíceps, antebrazo', 'otro', 'accesorio', 'superior', 'Mancuerna', 'principiante', 10, 15, 1, false,
  array['Agarre neutro','Codos quietos','Sin impulso','Control en la bajada']),
(null, 'Extensión de tríceps en polea', 'Tríceps', 'otro', 'accesorio', 'superior', 'Polea', 'principiante', 10, 15, 1, false,
  array['Codos pegados','Estira abajo del todo','Aprieta el tríceps','Vuelve con control']),
(null, 'Plancha', 'Core', 'core', 'accesorio', null, 'Peso corporal', 'principiante', null, null, 2, false,
  array['Cuerpo en línea','Aprieta glúteo y abdomen','No hundas la cadera','Medir en segundos, no en reps']),
(null, 'Elevación de piernas colgado', 'Core', 'core', 'accesorio', null, 'Peso corporal', 'intermedio', 10, 15, 1, false,
  array['Sin balanceo','Sube las rodillas al pecho','Controla la bajada','Aprieta el abdomen']);

-- Verificación: debería decir 30.
select count(*) as ejercicios_base from public.exercises where coach_id is null;
