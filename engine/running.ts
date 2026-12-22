// Motor de running: calcula las zonas de ritmo desde el test de Cooper y arma
// las sesiones de carrera. Se combina con la fuerza (entrenamiento concurrente).
//
// Zonas (relativas al ritmo del Cooper, que es un esfuerzo ~máximo de 12 min):
//   Z4 Intervalos  ≈ ritmo Cooper (o un pelín más rápido)
//   Z3 Umbral/Tempo≈ Cooper + 20 s/km
//   Z2 Fácil       ≈ umbral + 60 s/km  (conversacional, la mayoría del volumen)
//   Z1 Recuperación≈ umbral + 90 s/km

export interface ZonasRitmo {
  cooperSeg: number; // seg/km del test
  z4Seg: number;
  z3Seg: number;
  z2Seg: number;
  z1Seg: number;
}

function mmss(segPorKm: number): string {
  const s = Math.round(segPorKm);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${m}:${String(r).padStart(2, '0')}`;
}

/** Calcula las zonas (seg/km) a partir de la distancia del Cooper (km en 12 min). */
export function zonasDeCooper(distanciaKm: number): ZonasRitmo {
  const cooperSeg = (12 * 60) / distanciaKm; // seg/km al máximo
  const z3Seg = cooperSeg + 20; // umbral
  return {
    cooperSeg,
    z4Seg: Math.max(60, cooperSeg - 5), // intervalos (un pelín más rápido)
    z3Seg,
    z2Seg: z3Seg + 60, // fácil
    z1Seg: z3Seg + 90, // recuperación
  };
}

/** Tabla de zonas lista para mostrar (ritmo mm:ss por km). */
export function tablaZonas(distanciaKm: number): { zona: string; uso: string; ritmo: string }[] {
  const z = zonasDeCooper(distanciaKm);
  return [
    { zona: 'Z1 Recuperación', uso: 'trote regenerativo', ritmo: `${mmss(z.z1Seg)}/km` },
    { zona: 'Z2 Fácil', uso: 'base aeróbica (la mayoría)', ritmo: `${mmss(z.z2Seg)}/km` },
    { zona: 'Z3 Umbral/Tempo', uso: 'ritmo sostenido fuerte', ritmo: `${mmss(z.z3Seg)}/km` },
    { zona: 'Z4 Intervalos', uso: 'velocidad', ritmo: `${mmss(z.z4Seg)}/km` },
  ];
}

export type TipoRun = 'facil' | 'calidad' | 'largo';

// Video de movilidad articular para antes de correr (editable por el coach).
export const MOVILIDAD_VIDEO = 'https://www.youtube.com/watch?v=yWegugW_v4c';

export interface FaseRun {
  nombre: string;
  duracionMin: number;
  ritmo?: string; // mm:ss/km (si aplica)
  sensacion?: string; // guía por sensaciones
  descripcion: string;
  videoUrl?: string;
}

export interface SesionRunning {
  tipo: TipoRun;
  titulo: string;
  zona: string; // etiqueta de zona de la parte central
  ritmoTxt: string; // ritmo de la parte central (resumen)
  duracionMin: number; // total (suma de fases)
  fases: FaseRun[];
}

function faseMovilidad(): FaseRun {
  return {
    nombre: '1. Movilidad articular',
    duracionMin: 5,
    descripcion: 'Movilidad dinámica: cadera, tobillos, oscilaciones de piernas y círculos de brazos. Seguí el video.',
    videoUrl: MOVILIDAD_VIDEO,
  };
}

function faseCalentamiento(ritmoZ1: string): FaseRun {
  return {
    nombre: '2. Calentamiento',
    duracionMin: 8,
    ritmo: ritmoZ1,
    sensacion: 'muy suave, podés hablar sin esfuerzo',
    descripcion: 'Trote muy suave, subiendo de a poco. El calentamiento siempre es suave.',
  };
}

function faseVueltaCalma(ritmoZ1: string): FaseRun {
  return {
    nombre: '4. Vuelta a la calma',
    duracionMin: 5,
    ritmo: ritmoZ1,
    sensacion: 'suave',
    descripcion: 'Trote muy suave y caminata. Bajá pulsaciones y respiración. Siempre suave.',
  };
}

function armarSesion(tipo: TipoRun, central: FaseRun, z1: string): SesionRunning {
  const fases = [faseMovilidad(), faseCalentamiento(z1), central, faseVueltaCalma(z1)];
  const total = fases.reduce((s, f) => s + f.duracionMin, 0);
  const meta: Record<TipoRun, { titulo: string; zona: string }> = {
    facil: { titulo: 'Rodaje fácil (Z2)', zona: 'Z2 Fácil' },
    calidad: { titulo: 'Calidad — Intervalos (Z4)', zona: 'Z4 Intervalos' },
    largo: { titulo: 'Rodaje largo (Z2)', zona: 'Z2 Fácil' },
  };
  return {
    tipo,
    titulo: meta[tipo].titulo,
    zona: meta[tipo].zona,
    ritmoTxt: central.ritmo ?? '',
    duracionMin: total,
    fases,
  };
}

/** Arma las sesiones de running (1 a 3) según la cantidad asignada, por fases. */
export function sesionesRunning(cantidad: number, distanciaKm: number): SesionRunning[] {
  const z = zonasDeCooper(distanciaKm);
  const z1 = `${mmss(z.z1Seg)}/km`;
  const z2 = `${mmss(z.z2Seg)}/km`;
  const z4 = `${mmss(z.z4Seg)}/km`;

  const facil = armarSesion(
    'facil',
    {
      nombre: '3. Parte central — Rodaje fácil',
      duracionMin: 25,
      ritmo: z2,
      sensacion: 'conversacional (Z2)',
      descripcion: `Trote continuo a ${z2} (Z2). Si no podés hablar, bajá el ritmo.`,
    },
    z1,
  );

  const calidad = armarSesion(
    'calidad',
    {
      nombre: '3. Parte central — Intervalos',
      duracionMin: 22,
      ritmo: z4,
      sensacion: 'fuerte pero sostenible (Z4)',
      descripcion: `6 × 2 min a ${z4} (Z4) con 2 min de trote suave entre cada uno.`,
    },
    z1,
  );

  const largo = armarSesion(
    'largo',
    {
      nombre: '3. Parte central — Rodaje largo',
      duracionMin: 45,
      ritmo: z2,
      sensacion: 'cómodo y sostenido (Z2)',
      descripcion: `Rodaje largo continuo a ${z2} (Z2). Construye base aeróbica.`,
    },
    z1,
  );

  if (cantidad <= 0) return [];
  if (cantidad === 1) return [calidad];
  if (cantidad === 2) return [facil, calidad];
  return [facil, calidad, largo];
}

export type Objetivo = 'Bajar grasa' | 'Recomposición corporal' | 'Ganar músculo' | 'Rendimiento';

/** Distribución semanal fuerza/running según objetivo y días disponibles. */
export function distribucionConcurrente(
  objetivo: string,
  dias: number,
): { fuerza: number; running: number } {
  const concurrente = objetivo === 'Bajar grasa' || objetivo === 'Recomposición corporal' || objetivo === 'Rendimiento';

  if (!concurrente) {
    // Ganar músculo: fuerza manda, running opcional.
    return { fuerza: Math.min(dias, 5), running: dias >= 5 ? 1 : 0 };
  }

  // Concurrente (bajar grasa / recomp / rendimiento): combinar ambos.
  switch (Math.max(2, Math.min(6, dias))) {
    case 6:
      return { fuerza: 4, running: 3 };
    case 5:
      return { fuerza: 4, running: 2 };
    case 4:
      return { fuerza: 3, running: 2 };
    case 3:
      return { fuerza: 2, running: 1 };
    default:
      return { fuerza: 1, running: 1 };
  }
}
