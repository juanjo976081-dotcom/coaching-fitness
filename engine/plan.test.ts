import { describe, it, expect } from 'vitest';
import { armarPlan } from './plan';

const cargas = {
  'Sentadilla con barra': 100,
  'Peso muerto rumano': 90,
  'Press de banca': 80,
  'Press militar de pie': 45,
  'Jalón al pecho': 70,
  'Remo con barra': 65,
};

describe('armarPlan', () => {
  it('hombre tiene 4 días; mujer 5', () => {
    expect(armarPlan('hombre', 'intermedio', 1, cargas).dias).toHaveLength(4);
    expect(armarPlan('mujer', 'intermedio', 1, cargas).dias).toHaveLength(5);
  });

  it('ondulación: cada día conserva su zona', () => {
    const plan = armarPlan('hombre', 'intermedio', 1, cargas);
    const zonas = Object.fromEntries(plan.dias.map((d) => [d.nombre, d.zona]));
    expect(zonas['Push']).toBe('hipertrofia');
    expect(zonas['Pull']).toBe('fuerza');
    expect(zonas['Leg']).toBe('fuerza');
    expect(zonas['Full Body']).toBe('metabolico');
  });

  it('los principales siguen la zona del día (Leg = fuerza 5-8)', () => {
    const plan = armarPlan('hombre', 'intermedio', 1, cargas);
    const leg = plan.dias.find((d) => d.nombre === 'Leg')!;
    const sentadilla = leg.items.find((i) => i.nombre === 'Sentadilla con barra')!;
    expect(sentadilla.repMin).toBe(5);
    expect(sentadilla.repMax).toBe(8);
    expect(sentadilla.carga).toBe(100); // viene del testeo
  });

  it('accesorios van en rango de aislamiento (12-15 @ RIR 1)', () => {
    const plan = armarPlan('hombre', 'intermedio', 1, cargas);
    const leg = plan.dias.find((d) => d.nombre === 'Leg')!;
    const prensa = leg.items.find((i) => i.nombre === 'Prensa de pierna')!;
    expect(prensa.repMin).toBe(12);
    expect(prensa.repMax).toBe(15);
    expect(prensa.rir).toBe(1);
    expect(prensa.carga).toBeNull(); // no se testeó
  });

  it('individualización: el volumen escala por nivel', () => {
    const principiante = armarPlan('hombre', 'principiante', 1, cargas);
    const avanzado = armarPlan('hombre', 'avanzado', 1, cargas);
    const sPrinc = principiante.dias[0]!.items[0]!.series;
    const sAvz = avanzado.dias[0]!.items[0]!.series;
    expect(sAvz).toBeGreaterThan(sPrinc);
  });

  it('avanzados: método cluster en básicos de días de fuerza', () => {
    const plan = armarPlan('hombre', 'avanzado', 1, cargas);
    const pull = plan.dias.find((d) => d.nombre === 'Pull')!; // zona fuerza
    const remo = pull.items.find((i) => i.nombre === 'Remo con barra')!; // principal
    expect(remo.metodo).toBe('cluster');
    const push = plan.dias.find((d) => d.nombre === 'Push')!; // hipertrofia
    expect(push.items[0]!.metodo).toBeUndefined();
  });

  it('supercompensación: la semana 6 es de descarga y baja el volumen', () => {
    const normal = armarPlan('hombre', 'intermedio', 5, cargas);
    const deload = armarPlan('hombre', 'intermedio', 6, cargas);
    expect(deload.descarga).toBe(true);
    const sNormal = normal.dias[0]!.items[0]!.series;
    const sDeload = deload.dias[0]!.items[0]!.series;
    expect(sDeload).toBeLessThan(sNormal);
  });

  it('el compuesto principal va en serie sola con descanso largo', () => {
    const leg = armarPlan('hombre', 'intermedio', 1, cargas).dias.find((d) => d.nombre === 'Leg')!;
    const sentadilla = leg.items.find((i) => i.nombre === 'Sentadilla con barra')!;
    expect(sentadilla.agrupacion).toBe('solo');
    expect(sentadilla.bloque).toBe('A');
    expect(sentadilla.descansoSeg).toBe(180); // fuerza, descanso largo
  });

  it('los accesorios se agrupan en bi-series con descanso corto', () => {
    const leg = armarPlan('hombre', 'intermedio', 1, cargas).dias.find((d) => d.nombre === 'Leg')!;
    const prensa = leg.items.find((i) => i.nombre === 'Prensa de pierna')!;
    const curl = leg.items.find((i) => i.nombre === 'Curl femoral tumbado')!;
    expect(prensa.agrupacion).toBe('biserie');
    expect(prensa.bloque).toBe('C1');
    expect(curl.bloque).toBe('C2');
    expect(curl.descansoSeg).toBe(75); // descanso después del par
  });
});
