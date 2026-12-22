// Periodización de running hacia una carrera (de la metodología plan-running):
// bloques Base → Construcción → Específico → Taper, con sobrecarga progresiva,
// ondulación, descargas y taper para llegar en pico de forma a la fecha.

import { zonasDeCooper, MOVILIDAD_VIDEO, type FaseRun, type SesionRunning } from './running';

export type DistanciaCarrera = '5K' | '10K' | '21K' | '42K';
export type BloqueCarrera = 'Base' | 'Construcción' | 'Específico' | 'Taper';

function mmss(segPorKm: number): string {
  const s = Math.round(segPorKm);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

/** Semanas (enteras, mín. 1) desde hoy hasta la fecha de carrera. */
export function semanasHasta(fechaCarrera: string, hoy: Date = new Date()): number {
  const f = new Date(fechaCarrera);
  const diff = Math.ceil((f.getTime() - hoy.getTime()) / (7 * 864e5));
  return Math.max(1, diff);
}

/** Asigna un bloque a cada semana (1..total). Taper al final; luego Base/Constr/Específico. */
export function bloquesDeSemanas(total: number): BloqueCarrera[] {
  if (total <= 1) return ['Taper'];
  const taper = total >= 10 ? 2 : 1;
  const restante = total - taper;
  let base = Math.max(1, Math.round(restante * 0.4));
  let constr = Math.max(1, Math.round(restante * 0.35));
  let espec = restante - base - constr;
  // Ajustes si no cuadra por redondeo.
  while (espec < 1 && base > 1) {
    base--;
    espec = restante - base - constr;
  }
  while (espec < 1 && constr > 1) {
    constr--;
    espec = restante - base - constr;
  }
  const arr: BloqueCarrera[] = [];
  for (let i = 0; i < base; i++) arr.push('Base');
  for (let i = 0; i < constr; i++) arr.push('Construcción');
  for (let i = 0; i < Math.max(1, espec); i++) arr.push('Específico');
  for (let i = 0; i < taper; i++) arr.push('Taper');
  // Recortar/rellenar a 'total' por seguridad.
  return arr.slice(0, total);
}

function movilidad(): FaseRun {
  return {
    nombre: '1. Movilidad articular',
    duracionMin: 5,
    descripcion: 'Movilidad dinámica antes de correr. Seguí el video.',
    videoUrl: MOVILIDAD_VIDEO,
  };
}
function calentamiento(ritmoZ1: string): FaseRun {
  return {
    nombre: '2. Calentamiento',
    duracionMin: 10,
    ritmo: ritmoZ1,
    sensacion: 'muy suave',
    descripcion: 'Trote muy suave, subiendo de a poco. Siempre suave.',
  };
}
function calma(ritmoZ1: string): FaseRun {
  return {
    nombre: '4. Vuelta a la calma',
    duracionMin: 5,
    ritmo: ritmoZ1,
    sensacion: 'suave',
    descripcion: 'Trote muy suave y caminar. Bajá pulsaciones.',
  };
}
function sesion(
  tipo: SesionRunning['tipo'],
  titulo: string,
  zona: string,
  central: FaseRun,
  z1: string,
): SesionRunning {
  const fases = [movilidad(), calentamiento(z1), central, calma(z1)];
  return { tipo, titulo, zona, ritmoTxt: central.ritmo ?? '', duracionMin: fases.reduce((s, f) => s + f.duracionMin, 0), fases };
}

export interface SemanaCarrera {
  semana: number;
  total: number;
  bloque: BloqueCarrera;
  descarga: boolean;
  sesiones: SesionRunning[];
}

/** Arma las sesiones de running de UNA semana del plan de carrera. */
export function planSemanaCarrera(
  semana: number,
  total: number,
  distancia: DistanciaCarrera,
  cooperKm: number,
): SemanaCarrera {
  const bloques = bloquesDeSemanas(total);
  const bloque = bloques[Math.min(semana, total) - 1] ?? 'Base';
  const z = zonasDeCooper(cooperKm);
  const z1 = `${mmss(z.z1Seg)}/km`;
  const z2 = `${mmss(z.z2Seg)}/km`;
  const z3 = `${mmss(z.z3Seg)}/km`;
  const z4 = `${mmss(z.z4Seg)}/km`;

  // Descarga cada 4 semanas (salvo en Taper, que ya baja volumen).
  const descarga = bloque !== 'Taper' && semana % 4 === 0;

  // Rodaje fácil (siempre).
  const facil = sesion('facil', 'Rodaje fácil (Z2)', 'Z2 Fácil', {
    nombre: '3. Parte central — Rodaje fácil',
    duracionMin: descarga ? 20 : 30,
    ritmo: z2,
    sensacion: 'conversacional',
    descripcion: `Trote continuo a ${z2} (Z2).`,
  }, z1);

  // Sesión de calidad según el bloque (especificidad creciente).
  let calidad: SesionRunning;
  if (bloque === 'Base') {
    calidad = sesion('calidad', 'Calidad — Tempo suave (Z3)', 'Z3 Tempo', {
      nombre: '3. Parte central — Tempo',
      duracionMin: 20,
      ritmo: z3,
      sensacion: 'cómodamente fuerte',
      descripcion: `2 × 8 min a ${z3} (Z3) con 3 min de trote suave. Construye base de umbral.`,
    }, z1);
  } else if (bloque === 'Construcción') {
    calidad = sesion('calidad', 'Calidad — Intervalos (Z4)', 'Z4 Intervalos', {
      nombre: '3. Parte central — Intervalos',
      duracionMin: 25,
      ritmo: z4,
      sensacion: 'fuerte pero sostenible',
      descripcion: `6 × 3 min a ${z4} (Z4) con 2 min de trote suave. Desarrolla velocidad.`,
    }, z1);
  } else if (bloque === 'Específico') {
    calidad = sesion('calidad', `Calidad — Ritmo objetivo ${distancia}`, 'Ritmo de carrera', {
      nombre: '3. Parte central — Ritmo de carrera',
      duracionMin: 30,
      ritmo: z3,
      sensacion: 'ritmo de carrera, sostenible',
      descripcion: `3 × 10 min a ritmo objetivo (~${z3}) con 3 min de trote. Simula la carrera.`,
    }, z1);
  } else {
    // Taper: afilado, poco volumen, algo de intensidad.
    calidad = sesion('calidad', 'Afilado (Z4 corto)', 'Z4 Intervalos', {
      nombre: '3. Parte central — Afilado',
      duracionMin: 15,
      ritmo: z4,
      sensacion: 'rápido pero fresco',
      descripcion: `5 × 1 min a ${z4} (Z4) con 2 min de trote. Mantené la chispa, sin fatiga.`,
    }, z1);
  }

  // Rodaje largo (Z2), progresa por bloque y baja en descarga/taper.
  const largoBase: Record<BloqueCarrera, number> = { Base: 45, Construcción: 60, Específico: 75, Taper: 35 };
  let largoMin = largoBase[bloque];
  if (descarga) largoMin = Math.round(largoMin * 0.6);
  const largo = sesion('largo', 'Rodaje largo (Z2)', 'Z2 Fácil', {
    nombre: '3. Parte central — Rodaje largo',
    duracionMin: largoMin,
    ritmo: z2,
    sensacion: 'cómodo y sostenido',
    descripcion: `Rodaje largo continuo a ${z2} (Z2). Base aeróbica y resistencia.`,
  }, z1);

  // En taper, el largo se acorta y se quita si es la última semana.
  const sesiones = bloque === 'Taper' && semana === total ? [facil, calidad] : [facil, calidad, largo];

  return { semana, total, bloque, descarga, sesiones };
}
