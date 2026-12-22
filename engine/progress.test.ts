import { describe, it, expect } from 'vitest';
import { evaluarEjercicio } from './progress';
import type { EvaluacionEntrada, SerieRegistrada } from './types';

// Base: compuesto de tren inferior (sentadilla), técnica aprobada, fuera de calibración.
function entrada(series: SerieRegistrada[], over: Partial<EvaluacionEntrada> = {}): EvaluacionEntrada {
  return {
    cargaActual: 100,
    tipo: 'compuesto',
    tren: 'inferior',
    repMin: 6,
    repMax: 10,
    rirObjetivo: 2,
    series,
    tecnicaAprobada: true,
    semanasEntrenando: 10,
    ...over,
  };
}

describe('evaluarEjercicio — reglas de progresión (sección 8)', () => {
  it('Regla 1: dominó la carga (tope + RIR >= objetivo) -> subir y volver al mínimo', () => {
    const p = evaluarEjercicio(entrada([
      { reps: 10, rir: 2 },
      { reps: 10, rir: 2 },
      { reps: 10, rir: 3 },
    ]));
    expect(p.tipo).toBe('subir');
    expect(p.cargaPropuesta).toBe(105); // +5 kg tren inferior
    expect(p.repObjetivoNuevo).toBe(6); // vuelve al mínimo
  });

  it('Regla 2: carga liviana (RIR muy alto repetido) -> subir aunque no llegue al tope', () => {
    const p = evaluarEjercicio(entrada([
      { reps: 8, rir: 4 },
      { reps: 8, rir: 5 },
    ]));
    expect(p.tipo).toBe('subir');
    expect(p.cargaPropuesta).toBe(105);
  });

  it('Regla 3: dentro del rango con RIR objetivo -> mantener y sumar 1 rep', () => {
    const p = evaluarEjercicio(entrada([
      { reps: 8, rir: 2 },
      { reps: 8, rir: 2 },
    ]));
    expect(p.tipo).toBe('mantener');
    expect(p.cargaPropuesta).toBe(100);
    expect(p.repObjetivoNuevo).toBe(9);
  });

  it('Regla 4a: no llegó al mínimo del rango -> bajar carga', () => {
    const p = evaluarEjercicio(entrada([
      { reps: 5, rir: 1 },
      { reps: 4, rir: 0 },
    ]));
    expect(p.tipo).toBe('bajar');
    expect(p.cargaPropuesta).toBe(92.5); // -7.5%
  });

  it('Regla 4b: fallo (RIR 0) en varias series -> bajar carga', () => {
    const p = evaluarEjercicio(entrada([
      { reps: 7, rir: 0 },
      { reps: 7, rir: 0 },
    ]));
    expect(p.tipo).toBe('bajar');
  });

  it('tren superior usa incremento de 2.5 kg', () => {
    const p = evaluarEjercicio(entrada([
      { reps: 10, rir: 2 },
      { reps: 10, rir: 2 },
    ], { tipo: 'compuesto', tren: 'superior', cargaActual: 60 }));
    expect(p.tipo).toBe('subir');
    expect(p.cargaPropuesta).toBe(62.5);
  });
});

describe('evaluarEjercicio — frenos', () => {
  it('Freno de técnica: no sube carga, suma 1 rep', () => {
    const p = evaluarEjercicio(entrada([
      { reps: 10, rir: 2 },
      { reps: 10, rir: 2 },
    ], { tecnicaAprobada: false }));
    expect(p.tipo).toBe('sumar_rep');
    expect(p.cargaPropuesta).toBe(100); // carga sin cambios
    expect(p.frenos).toContain('tecnica');
  });

  it('Freno de confianza: en calibración progresa conservador (suma rep, no sube)', () => {
    const p = evaluarEjercicio(entrada([
      { reps: 10, rir: 2 },
      { reps: 10, rir: 2 },
    ], { semanasEntrenando: 1 }));
    expect(p.tipo).toBe('sumar_rep');
    expect(p.cargaPropuesta).toBe(100);
    expect(p.frenos).toContain('confianza');
  });

  it('Freno de seguridad: el incremento por sesión se topa', () => {
    const p = evaluarEjercicio(entrada([
      { reps: 10, rir: 2 },
      { reps: 10, rir: 2 },
    ], { cargaActual: 100, incrementos: { superior: 2.5, inferior: 20 } }));
    expect(p.tipo).toBe('subir');
    expect(p.cargaPropuesta).toBe(105); // topado en 5 kg, no +20
    expect(p.frenos).toContain('seguridad');
  });

  it('La seguridad manda sobre el "liviano": aunque sobre RIR, si no llega al mínimo baja', () => {
    const p = evaluarEjercicio(entrada([
      { reps: 4, rir: 5 },
      { reps: 4, rir: 5 },
    ]));
    expect(p.tipo).toBe('bajar');
  });

  it('Sin series registradas -> mantener', () => {
    const p = evaluarEjercicio(entrada([]));
    expect(p.tipo).toBe('mantener');
    expect(p.repObjetivoNuevo).toBeNull();
  });
});
