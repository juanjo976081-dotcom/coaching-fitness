import { describe, it, expect } from 'vitest';
import {
  volumenObjetivo,
  dosificacionPorTipo,
  splitDe,
  esSemanaDescarga,
  volumenConDescarga,
} from './prescribe';

describe('prescripción inicial', () => {
  it('volumen por nivel', () => {
    expect(volumenObjetivo('principiante')).toEqual({ min: 10, max: 12 });
    expect(volumenObjetivo('intermedio')).toEqual({ min: 14, max: 18 });
    expect(volumenObjetivo('avanzado')).toEqual({ min: 18, max: 22 });
  });

  it('dosificación: compuestos 6-10 @ RIR 2, accesorios 10-15 @ RIR 1', () => {
    expect(dosificacionPorTipo('compuesto')).toEqual({ repMin: 6, repMax: 10, rirObjetivo: 2 });
    expect(dosificacionPorTipo('accesorio')).toEqual({ repMin: 10, repMax: 15, rirObjetivo: 1 });
  });

  it('split por sexo: hombre 4 días, mujer 5 días', () => {
    expect(splitDe('hombre')).toEqual({ dias: ['Push', 'Pull', 'Leg', 'Full Body'], diasPorSemana: 4 });
    expect(splitDe('mujer').diasPorSemana).toBe(5);
    expect(splitDe('mujer').dias).toContain('Glúteo');
  });
});

describe('descarga', () => {
  it('la semana 6 es de descarga, la 5 y la 7 no', () => {
    expect(esSemanaDescarga(5)).toBe(false);
    expect(esSemanaDescarga(6)).toBe(true);
    expect(esSemanaDescarga(7)).toBe(false);
    expect(esSemanaDescarga(12)).toBe(true);
  });

  it('en descarga el volumen baja ~45%', () => {
    expect(volumenConDescarga(20, 6)).toBe(11); // 20 * 0.55 = 11
    expect(volumenConDescarga(20, 5)).toBe(20); // semana normal, sin cambios
  });
});
