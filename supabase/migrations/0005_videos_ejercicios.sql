-- =============================================================================
-- Carga videos de YouTube (sugerencias) a cada ejercicio de la librería base.
-- Son links reales y gratis, para arrancar. Revisalos en la app y cambiá los
-- que no te gusten, o reemplazalos por los tuyos cuando los grabes.
-- Correr una vez en el SQL Editor.
-- =============================================================================

update public.exercises e
set video_url = v.url
from (values
  -- Compuestos
  ('Sentadilla con barra',            'https://www.youtube.com/watch?v=zWhrzLouoQ0'),
  ('Prensa de pierna',                'https://www.youtube.com/watch?v=FRMnJeYT14o'),
  ('Sentadilla búlgara',              'https://www.youtube.com/watch?v=IdilLr9nyuQ'),
  ('Peso muerto rumano',              'https://www.youtube.com/watch?v=UgqrPwoTick'),
  ('Peso muerto convencional',        'https://www.youtube.com/watch?v=7KL8SgCP4KQ'),
  ('Hip thrust',                      'https://www.youtube.com/watch?v=HYhnS0mln-E'),
  ('Press de banca',                  'https://www.youtube.com/watch?v=fqsTgdTPRQU'),
  ('Press inclinado con mancuernas',  'https://www.youtube.com/watch?v=oTD5g77GgSA'),
  ('Press militar de pie',            'https://www.youtube.com/watch?v=WREUHExSxDc'),
  ('Press de hombro con mancuernas',  'https://www.youtube.com/watch?v=4TfdWfi6je8'),
  ('Dominadas',                       'https://www.youtube.com/watch?v=OjVOjO_8f30'),
  ('Jalón al pecho',                  'https://www.youtube.com/watch?v=3kudM9qYrNI'),
  ('Remo con barra',                  'https://www.youtube.com/watch?v=OP_MHVSrTx4'),
  ('Remo en máquina',                 'https://www.youtube.com/watch?v=1TAuQ2mlsio'),
  -- Accesorios
  ('Zancadas caminando',              'https://www.youtube.com/watch?v=Yoq9G5lYGCQ'),
  ('Curl femoral tumbado',            'https://www.youtube.com/watch?v=sRMO3SbTqjk'),
  ('Extensión de cuádriceps',         'https://www.youtube.com/watch?v=rf5Nxw0vaOc'),
  ('Puente de glúteo en suelo',       'https://www.youtube.com/watch?v=1MBUAbYnbec'),
  ('Patada de glúteo en polea',       'https://www.youtube.com/watch?v=4Thidg8WLFs'),
  ('Abducción de cadera en máquina',  'https://www.youtube.com/watch?v=ILVnTiduDIY'),
  ('Elevación de gemelos',            'https://www.youtube.com/watch?v=6bCxgrcRkEE'),
  ('Aperturas en pec deck',           'https://www.youtube.com/watch?v=NfQJyaxAJX8'),
  ('Elevaciones laterales',           'https://www.youtube.com/watch?v=V3LaKO8iZUE'),
  ('Face pull',                       'https://www.youtube.com/watch?v=tIuXc_X8T4I'),
  ('Pull-over en polea',              'https://www.youtube.com/watch?v=ESxrBlMSlIk'),
  ('Curl de bíceps con barra',        'https://www.youtube.com/watch?v=P6swDsMzqm0'),
  ('Curl martillo',                   'https://www.youtube.com/watch?v=RHdacbwKbTo'),
  ('Extensión de tríceps en polea',   'https://www.youtube.com/watch?v=mcae9hNQn50'),
  ('Plancha',                         'https://www.youtube.com/watch?v=60mw8lzhxU4'),
  ('Elevación de piernas colgado',    'https://www.youtube.com/watch?v=yJW8Gsovjfo')
) as v(nombre, url)
where e.nombre = v.nombre and e.coach_id is null;

-- Verificación: debería decir 30.
select count(*) as con_video from public.exercises where coach_id is null and video_url is not null;
