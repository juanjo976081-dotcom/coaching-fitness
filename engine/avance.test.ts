import { describe, it, expect } from 'vitest';
import { evaluarAvance } from './avance';

describe('evaluarAvance', () => {
  it('avanza si entrenó al menos el 60% de los días', () => {
    expect(evaluarAvance(1, 10, 3, 5)).toBe('avanzar'); // 3 de 5 (umbral 3)
    expect(evaluarAvance(1, 10, 5, 5)).toBe('avanzar');
  });

  it('mantiene si no asistió lo suficiente', () => {
    expect(evaluarAvance(1, 10, 2, 5)).toBe('mantener'); // 2 < umbral 3
    expect(evaluarAvance(2, 10, 0, 5)).toBe('mantener');
  });

  it('finaliza al llegar a la última semana', () => {
    expect(evaluarAvance(10, 10, 5, 5)).toBe('finalizado');
    expect(evaluarAvance(11, 10, 5, 5)).toBe('finalizado');
  });

  it('sin total (recomp) nunca finaliza', () => {
    expect(evaluarAvance(8, null, 4, 6)).toBe('avanzar');
  });
});
