import { describe, it, expect } from 'vitest';
import { zonasDeCooper, tablaZonas, sesionesRunning, distribucionConcurrente } from './running';

describe('zonas desde el Cooper', () => {
  it('2 km en 12 min = ritmo Cooper 6:00/km y zonas derivadas', () => {
    const z = zonasDeCooper(2); // 720s / 2 = 360 s/km = 6:00
    expect(z.cooperSeg).toBe(360);
    expect(z.z3Seg).toBe(380); // umbral = +20
    expect(z.z2Seg).toBe(440); // fácil = umbral + 60
    expect(z.z1Seg).toBe(470); // recuperación = umbral + 90
    expect(z.z4Seg).toBe(355); // intervalos = cooper - 5
  });

  it('la tabla muestra ritmos en mm:ss/km', () => {
    const t = tablaZonas(2);
    const z2 = t.find((r) => r.zona.startsWith('Z2'))!;
    expect(z2.ritmo).toBe('7:20/km'); // 440s
  });
});

describe('sesiones de running', () => {
  it('1 run = calidad; 2 = fácil+calidad; 3 = fácil+calidad+largo', () => {
    expect(sesionesRunning(1, 2).map((s) => s.tipo)).toEqual(['calidad']);
    expect(sesionesRunning(2, 2).map((s) => s.tipo)).toEqual(['facil', 'calidad']);
    expect(sesionesRunning(3, 2).map((s) => s.tipo)).toEqual(['facil', 'calidad', 'largo']);
  });

  it('cada sesión tiene 4 fases (movilidad c/video, calentamiento, central, vuelta a la calma)', () => {
    const s = sesionesRunning(1, 2)[0]!;
    expect(s.fases).toHaveLength(4);
    expect(s.fases[0]!.nombre).toContain('Movilidad');
    expect(s.fases[0]!.videoUrl).toBeTruthy();
    expect(s.fases[3]!.nombre).toContain('Vuelta a la calma');
    // la duración total es la suma de las fases
    expect(s.duracionMin).toBe(s.fases.reduce((a, f) => a + f.duracionMin, 0));
  });
});

describe('distribución concurrente', () => {
  it('recomposición combina fuerza y running según días', () => {
    expect(distribucionConcurrente('Recomposición corporal', 6)).toEqual({ fuerza: 4, running: 3 });
    expect(distribucionConcurrente('Recomposición corporal', 4)).toEqual({ fuerza: 3, running: 2 });
    expect(distribucionConcurrente('Bajar grasa', 3)).toEqual({ fuerza: 2, running: 1 });
  });

  it('ganar músculo prioriza fuerza, running opcional', () => {
    expect(distribucionConcurrente('Ganar músculo', 4)).toEqual({ fuerza: 4, running: 0 });
    expect(distribucionConcurrente('Ganar músculo', 6)).toEqual({ fuerza: 5, running: 1 });
  });
});
