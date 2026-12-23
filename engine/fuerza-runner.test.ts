import { describe, it, expect } from 'vitest';
import { armarFuerzaRunner } from './fuerza-runner';

describe('armarFuerzaRunner', () => {
  it('genera 2 días full-body de bajo volumen', () => {
    const dias = armarFuerzaRunner('intermedio', {});
    expect(dias).toHaveLength(2);
    // compuestos principales en fuerza (5-8), descanso largo, bajo volumen
    const sentadilla = dias[0]!.items.find((i) => i.nombre === 'Sentadilla con barra')!;
    expect(sentadilla.rol).toBe('principal');
    expect(sentadilla.repMin).toBe(5);
    expect(sentadilla.series).toBe(3);
    expect(sentadilla.descansoSeg).toBe(180);
  });

  it('usa las cargas del testeo si existen', () => {
    const dias = armarFuerzaRunner('intermedio', { 'Sentadilla con barra': 90 });
    const s = dias[0]!.items.find((i) => i.nombre === 'Sentadilla con barra')!;
    expect(s.carga).toBe(90);
  });
});
