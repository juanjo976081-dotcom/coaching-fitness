// 🧠 Corazón del sistema: evalúa una sesión registrada y propone la progresión.
// Toda propuesta nace "pendiente": el coach la aprueba o ajusta antes de que
// llegue al cliente (modelo semi-automático).

import { CONFIG_MOTOR } from './config';
import type { EvaluacionEntrada, Propuesta } from './types';

function redondear(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Evalúa UN ejercicio tras una sesión y devuelve la propuesta de progresión.
 * Implementa las reglas de la sección 8 del brief, en orden de prioridad:
 *   0. Sin series registradas -> mantener.
 *   4. Seguridad primero: no llegó al mínimo o fue al fallo varias veces -> bajar.
 *   1. Dominó la carga (tope del rango + RIR >= objetivo) -> subir.
 *   2. Carga liviana (RIR muy alto repetido) -> subir.
 *   3. Default: progresión en curso -> mantener y sumar 1 rep.
 *
 * Frenos sobre cualquier "subir":
 *   - Técnica no aprobada  -> no sube carga; suma 1 rep.
 *   - En calibración       -> conservador; suma 1 rep en vez de subir carga.
 *   - Seguridad            -> el incremento se topa en maxIncrementoPorSesionKg.
 */
export function evaluarEjercicio(e: EvaluacionEntrada, config = CONFIG_MOTOR): Propuesta {
  const base = { cargaActual: e.cargaActual, estado: 'pendiente' as const };

  // Regla 0: sin registro.
  if (e.series.length === 0) {
    return {
      ...base,
      tipo: 'mantener',
      cargaPropuesta: e.cargaActual,
      repObjetivoNuevo: null,
      razon: 'Sin series registradas: mantengo el plan como está.',
      frenos: [],
    };
  }

  const incrementos = e.incrementos ?? config.incrementosCarga;
  const incBase = e.tren === 'superior' ? incrementos.superior : incrementos.inferior;
  const incremento = Math.min(incBase, config.maxIncrementoPorSesionKg);

  const reps = e.series.map((s) => s.reps);
  const rirs = e.series.map((s) => s.rir);
  const minReps = Math.min(...reps);

  const todasLleganAlTope = reps.every((r) => r >= e.repMax);
  const algunaBajoMin = reps.some((r) => r < e.repMin);
  const todasRirSobran = rirs.every((r) => r >= e.rirObjetivo);
  const seriesRirMuyAlto = rirs.filter((r) => r >= e.rirObjetivo + config.margenRirLiviano).length;
  const seriesAFallo = rirs.filter((r) => r <= 0).length;

  const enCalibracion = e.semanasEntrenando < config.semanasCalibracion;

  // --- Regla 4 (prioridad de seguridad) ---
  if (algunaBajoMin || seriesAFallo >= config.seriesParaRepetido) {
    return {
      ...base,
      tipo: 'bajar',
      cargaPropuesta: redondear(e.cargaActual * (1 - config.bajadaCargaPct)),
      repObjetivoNuevo: e.repMin,
      razon: 'Carga alta o fatiga: no llegó al mínimo del rango o llegó al fallo en varias series.',
      frenos: [],
    };
  }

  // Construye una subida aplicando los frenos de técnica, confianza y seguridad.
  const construirSubida = (razon: string): Propuesta => {
    const frenos: string[] = [];

    if (!e.tecnicaAprobada) {
      frenos.push('tecnica');
      return {
        ...base,
        tipo: 'sumar_rep',
        cargaPropuesta: e.cargaActual,
        repObjetivoNuevo: Math.min(e.repMax, minReps + 1),
        razon: `${razon} Freno de técnica: mantengo la carga y sumamos 1 rep hasta que apruebes la técnica.`,
        frenos,
      };
    }

    if (enCalibracion) {
      frenos.push('confianza');
      return {
        ...base,
        tipo: 'sumar_rep',
        cargaPropuesta: e.cargaActual,
        repObjetivoNuevo: Math.min(e.repMax, minReps + 1),
        razon: `${razon} Semanas de calibración: progresión conservadora, sumamos 1 rep en vez de subir carga.`,
        frenos,
      };
    }

    if (incBase > config.maxIncrementoPorSesionKg) frenos.push('seguridad');
    return {
      ...base,
      tipo: 'subir',
      cargaPropuesta: redondear(e.cargaActual + incremento),
      repObjetivoNuevo: e.repMin, // al subir carga, se vuelve al mínimo del rango
      razon,
      frenos,
    };
  };

  // --- Regla 1: dominó la carga ---
  if (todasLleganAlTope && todasRirSobran) {
    return construirSubida('Dominó la carga: completó el tope del rango en todas las series y le sobró esfuerzo.');
  }

  // --- Regla 2: carga liviana ---
  if (seriesRirMuyAlto >= config.seriesParaRepetido) {
    return construirSubida('La carga quedó liviana: RIR real muy por encima del objetivo en varias series.');
  }

  // --- Regla 3 (default): progresión en curso ---
  return {
    ...base,
    tipo: 'mantener',
    cargaPropuesta: e.cargaActual,
    repObjetivoNuevo: Math.min(e.repMax, minReps + 1),
    razon: 'Progresión en curso: dentro del rango con RIR cercano al objetivo. Meta: sumar 1 rep.',
    frenos: [],
  };
}
