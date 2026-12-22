// Prescripción inicial y reglas de volumen/descarga (sección 8 del brief).
// Puro y testeable: no toca base de datos ni UI.

import { CONFIG_MOTOR, DIAS_POR_SEMANA, SPLITS } from './config';
import type { Nivel, Sexo, TipoEjercicio } from './types';

/** Volumen objetivo (series por grupo muscular/semana) según nivel. */
export function volumenObjetivo(nivel: Nivel, config = CONFIG_MOTOR) {
  return config.volumenSemanalPorNivel[nivel];
}

/** Rango de reps y RIR objetivo según el tipo de ejercicio. */
export function dosificacionPorTipo(tipo: TipoEjercicio, config = CONFIG_MOTOR) {
  return config.dosificacion[tipo];
}

/** Split (días) y frecuencia semanal según sexo. */
export function splitDe(sexo: Sexo) {
  return { dias: SPLITS[sexo], diasPorSemana: DIAS_POR_SEMANA[sexo] };
}

/** ¿La semana indicada (1-based) es de descarga? */
export function esSemanaDescarga(semana: number, config = CONFIG_MOTOR): boolean {
  return semana > 0 && semana % config.descarga.cadaSemanas === 0;
}

/** Ajusta las series de la semana si es de descarga; si no, las deja igual. */
export function volumenConDescarga(seriesBase: number, semana: number, config = CONFIG_MOTOR): number {
  if (esSemanaDescarga(semana, config)) {
    return Math.round(seriesBase * (1 - config.descarga.reduccionVolumen));
  }
  return seriesBase;
}
