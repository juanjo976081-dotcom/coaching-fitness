// ⚙️ TODAS las reglas del motor viven acá (sección 8 del brief).
// Juanjo: podés ajustar estos números sin tocar la lógica. Cambiar un valor acá
// cambia el comportamiento del motor en toda la app.

import type { Sexo, TipoEjercicio } from './types';

export const CONFIG_MOTOR = {
  // Volumen = series efectivas por grupo muscular por semana, según nivel.
  volumenSemanalPorNivel: {
    principiante: { min: 10, max: 12 },
    intermedio: { min: 14, max: 18 },
    avanzado: { min: 18, max: 22 },
  },

  // Rango de reps y RIR objetivo por tipo de ejercicio.
  // Compuestos (predominantes): 6-10 reps a RIR 2-3  -> objetivo operativo 2.
  // Accesorios (aislamiento):   10-15 reps a RIR 1-2  -> objetivo operativo 1.
  dosificacion: {
    compuesto: { repMin: 6, repMax: 10, rirObjetivo: 2 },
    accesorio: { repMin: 10, repMax: 15, rirObjetivo: 1 },
  } satisfies Record<TipoEjercicio, { repMin: number; repMax: number; rirObjetivo: number }>,

  // Incrementos de carga por defecto (configurables por cliente según sus discos).
  incrementosCarga: { superior: 2.5, inferior: 5 }, // kg

  // Freno de seguridad: tope de subida de carga por sesión.
  maxIncrementoPorSesionKg: 5,

  // Cuánto bajar la carga cuando hay fatiga / no llega al mínimo (rango 5-10%).
  bajadaCargaPct: 0.075, // 7.5%

  // Descarga: cada N semanas, reducir el volumen (rango -40% a -50%).
  descarga: { cadaSemanas: 6, reduccionVolumen: 0.45 },

  // Progresión de volumen entre bloques si la recuperación es buena.
  seriesExtraPorBloque: { min: 1, max: 2 },

  // Factor de confianza: progresión conservadora las primeras semanas,
  // porque la percepción de RIR del principiante todavía no es fiable.
  semanasCalibracion: 3,

  // "RIR real muy alto repetido" = por encima del objetivo en este margen.
  margenRirLiviano: 2,

  // Cuántas series deben cumplir una condición para considerarla "repetida".
  seriesParaRepetido: 2,

  // Descansos (segundos). Principales = series solas con descanso largo (fuerza).
  // Accesorios = bi-series con descanso corto.
  descansoSeg: {
    principalFuerza: 180,
    principalHipertrofia: 120,
    principalMetabolico: 90,
    biserieTransicion: 20, // entre los dos ejercicios de la bi-serie
    biserie: 75, // después del par
    accesorioSolo: 75, // accesorio suelto (sin par)
  },
} as const;

// Split según sexo y nivel (sección 8 del brief).
export const SPLITS: Record<Sexo, readonly string[]> = {
  hombre: ['Push', 'Pull', 'Leg', 'Full Body'], // 4 días
  mujer: ['Pierna', 'Push', 'Glúteo', 'Pull', 'Pierna-Glúteo'], // 5 días
};

export const DIAS_POR_SEMANA: Record<Sexo, number> = { hombre: 4, mujer: 5 };
