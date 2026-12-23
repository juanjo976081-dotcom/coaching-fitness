// Decide si el plan avanza a la siguiente semana según la ASISTENCIA real.
// El plan NO avanza si la persona no entrenó lo suficiente (no avanza a ciegas).

export type ResultadoAvance = 'avanzar' | 'mantener' | 'finalizado';

/**
 * @param semana        semana actual del plan (1-based)
 * @param total         semanas totales del plan (null si no tiene fin, p. ej. recomp)
 * @param entrenados    días entrenados en la última semana
 * @param objetivoDias  días de entrenamiento que tiene la semana del plan
 */
export function evaluarAvance(
  semana: number,
  total: number | null,
  entrenados: number,
  objetivoDias: number,
): ResultadoAvance {
  if (total != null && semana >= total) return 'finalizado';
  const umbral = Math.max(1, Math.ceil(objetivoDias * 0.6)); // al menos el 60% asistido
  return entrenados >= umbral ? 'avanzar' : 'mantener';
}
