// Plantillas de entrenamiento por sexo y split. Aplican ondulación de la carga:
// cada día tiene una ZONA de intensidad distinta. El volumen escala por nivel
// (ver engine/plan.ts) y la supercompensación entra con la descarga del motor.

import type { Sexo } from './types';

export type Zona = 'fuerza' | 'hipertrofia' | 'metabolico';

export interface ZonaDosis {
  repMin: number;
  repMax: number;
  rir: number;
}

// Rangos por zona (ondulación de intensidad).
export const ZONAS: Record<Zona, ZonaDosis> = {
  fuerza: { repMin: 5, repMax: 8, rir: 2 }, // más carga, menos reps
  hipertrofia: { repMin: 8, repMax: 12, rir: 2 }, // trabajo medio
  metabolico: { repMin: 12, repMax: 15, rir: 1 }, // más reps, aislamiento
};

export interface ItemPlantilla {
  nombre: string; // debe existir en la librería
  rol: 'principal' | 'accesorio';
  seriesBase: number; // series para nivel intermedio (se escala por nivel)
}

export interface DiaPlantilla {
  nombre: string; // Push, Pull, Pierna...
  zona: Zona; // zona de intensidad del día (ondulación)
  items: ItemPlantilla[];
}

const P = (nombre: string, seriesBase = 4): ItemPlantilla => ({ nombre, rol: 'principal', seriesBase });
const A = (nombre: string, seriesBase = 3): ItemPlantilla => ({ nombre, rol: 'accesorio', seriesBase });

export const PLANTILLAS: Record<Sexo, DiaPlantilla[]> = {
  hombre: [
    {
      nombre: 'Push',
      zona: 'hipertrofia',
      items: [
        P('Press de banca'),
        P('Press militar de pie'),
        A('Press inclinado con mancuernas'),
        A('Aperturas en pec deck'),
        A('Elevaciones laterales'),
        A('Extensión de tríceps en polea'),
      ],
    },
    {
      nombre: 'Pull',
      zona: 'fuerza',
      items: [
        P('Jalón al pecho'),
        P('Remo con barra'),
        A('Remo en máquina'),
        A('Face pull'),
        A('Curl de bíceps con barra'),
        A('Curl martillo'),
      ],
    },
    {
      nombre: 'Leg',
      zona: 'fuerza',
      items: [
        P('Sentadilla con barra'),
        P('Peso muerto rumano'),
        A('Prensa de pierna'),
        A('Curl femoral tumbado'),
        A('Extensión de cuádriceps'),
        A('Elevación de gemelos'),
      ],
    },
    {
      nombre: 'Full Body',
      zona: 'metabolico',
      items: [
        P('Hip thrust'),
        P('Press de hombro con mancuernas'),
        A('Jalón al pecho'),
        A('Zancadas caminando'),
        A('Plancha'),
        A('Elevación de piernas colgado'),
      ],
    },
  ],
  mujer: [
    {
      nombre: 'Pierna',
      zona: 'fuerza',
      items: [
        P('Sentadilla con barra'),
        P('Prensa de pierna'),
        A('Zancadas caminando'),
        A('Extensión de cuádriceps'),
        A('Elevación de gemelos'),
      ],
    },
    {
      nombre: 'Push',
      zona: 'hipertrofia',
      items: [
        P('Press de banca'),
        P('Press de hombro con mancuernas'),
        A('Aperturas en pec deck'),
        A('Elevaciones laterales'),
        A('Extensión de tríceps en polea'),
      ],
    },
    {
      nombre: 'Glúteo',
      zona: 'hipertrofia',
      items: [
        P('Hip thrust'),
        P('Peso muerto rumano'),
        A('Patada de glúteo en polea'),
        A('Abducción de cadera en máquina'),
        A('Puente de glúteo en suelo'),
      ],
    },
    {
      nombre: 'Pull',
      zona: 'fuerza',
      items: [
        P('Jalón al pecho'),
        P('Remo en máquina'),
        A('Face pull'),
        A('Pull-over en polea'),
        A('Curl de bíceps con barra'),
      ],
    },
    {
      nombre: 'Pierna-Glúteo',
      zona: 'metabolico',
      items: [
        P('Sentadilla búlgara'),
        P('Peso muerto rumano'),
        A('Hip thrust'),
        A('Curl femoral tumbado'),
        A('Abducción de cadera en máquina'),
      ],
    },
  ],
};
