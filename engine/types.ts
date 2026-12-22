// Tipos del motor de coaching. Puro, sin dependencias de UI ni base de datos.

export type Nivel = 'principiante' | 'intermedio' | 'avanzado';
export type Sexo = 'hombre' | 'mujer';
export type TipoEjercicio = 'compuesto' | 'accesorio'; // predominante | accesorio
export type Tren = 'superior' | 'inferior'; // para elegir el incremento de carga
export type Fase = 'definicion' | 'mantenimiento' | 'volumen';

export type TipoPropuesta = 'subir' | 'mantener' | 'sumar_rep' | 'bajar';

/** Una serie tal como la registró el cliente en el gimnasio. */
export interface SerieRegistrada {
  reps: number; // repeticiones logradas
  rir: number; // RIR percibido (repeticiones en reserva)
}

/** Lo que el motor necesita saber de un ejercicio para evaluar la sesión. */
export interface EvaluacionEntrada {
  cargaActual: number; // kg usados en el ejercicio
  tipo: TipoEjercicio;
  tren: Tren; // superior o inferior (define el incremento)
  repMin: number; // mínimo del rango objetivo
  repMax: number; // tope del rango objetivo
  rirObjetivo: number; // RIR objetivo de las series principales
  series: SerieRegistrada[]; // series registradas por el cliente
  tecnicaAprobada: boolean; // ¿el coach aprobó la técnica de este patrón?
  semanasEntrenando: number; // para el factor de confianza (calibración)
  incrementos?: { superior: number; inferior: number }; // override por cliente (discos disponibles)
}

/** La propuesta que genera el motor. Siempre nace "pendiente" de aprobación del coach. */
export interface Propuesta {
  tipo: TipoPropuesta;
  cargaActual: number;
  cargaPropuesta: number;
  repObjetivoNuevo: number | null; // nueva meta de reps, si aplica
  razon: string; // explicación para el coach
  frenos: string[]; // frenos aplicados: 'tecnica' | 'confianza' | 'seguridad'
  estado: 'pendiente';
}
