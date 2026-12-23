-- =============================================================================
-- Videos (YouTube) para los ejercicios de casa (mancuernas y peso corporal).
-- Para que ningún plan quede sin video, sin importar el equipo del cliente.
-- Correr una vez en el SQL Editor. Revisá/cambiá los que quieras en el panel.
-- =============================================================================

update public.exercises e
set video_url = v.url
from (values
  ('Sentadilla goblet con mancuerna',       'https://www.youtube.com/watch?v=5HHITKuLxUs'),
  ('Peso muerto rumano con mancuernas',     'https://www.youtube.com/watch?v=9j_L1KgpK8Y'),
  ('Hip thrust con mancuerna',              'https://www.youtube.com/watch?v=KjRmMnc_aQw'),
  ('Remo con mancuerna',                    'https://www.youtube.com/watch?v=2-MNPKxwfcE'),
  ('Pull-over con mancuerna',               'https://www.youtube.com/watch?v=H_3nFCO8t_E'),
  ('Curl de bíceps con mancuernas',         'https://www.youtube.com/watch?v=8BsqlTaRg6Q'),
  ('Patada de tríceps con mancuerna',       'https://www.youtube.com/watch?v=BhXYRgN3kg8'),
  ('Sentadilla libre',                      'https://www.youtube.com/watch?v=G5MkBg97nmI'),
  ('Sentadilla búlgara a peso corporal',    'https://www.youtube.com/watch?v=suP7Rg8Uc3g'),
  ('Zancadas a peso corporal',              'https://www.youtube.com/watch?v=zhZDBg3hpeI'),
  ('Peso muerto rumano a una pierna',       'https://www.youtube.com/watch?v=vwwK10_RAK8'),
  ('Flexiones',                             'https://www.youtube.com/watch?v=2p-zLSXQZck'),
  ('Flexiones inclinadas',                  'https://www.youtube.com/watch?v=uCTbmCjiF7Y'),
  ('Flexiones pica',                        'https://www.youtube.com/watch?v=xMvv9gFxCBM'),
  ('Remo invertido',                        'https://www.youtube.com/watch?v=ryTumE86-O4'),
  ('Fondos de tríceps en banco',            'https://www.youtube.com/watch?v=V1K9BFx9OeM'),
  ('Elevación de gemelos a una pierna',     'https://www.youtube.com/watch?v=1M8FJIyHk_8')
) as v(nombre, url)
where e.nombre = v.nombre and e.coach_id is null;

select count(*) as sin_video from public.exercises where coach_id is null and video_url is null;
