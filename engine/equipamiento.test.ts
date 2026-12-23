import { describe, it, expect } from 'vitest';
import { equipamientosPermitidos, adaptarEjercicio, type EjLib } from './equipamiento';

const lib: EjLib[] = [
  { id: '1', nombre: 'Press de banca', patron: 'empuje_horizontal', tipo: 'compuesto', tren: 'superior', equipamiento: 'Barra' },
  { id: '2', nombre: 'Press inclinado con mancuernas', patron: 'empuje_horizontal', tipo: 'compuesto', tren: 'superior', equipamiento: 'Mancuerna' },
  { id: '3', nombre: 'Flexiones', patron: 'empuje_horizontal', tipo: 'compuesto', tren: 'superior', equipamiento: 'Peso corporal' },
  { id: '4', nombre: 'Sentadilla con barra', patron: 'rodilla_dominante', tipo: 'compuesto', tren: 'inferior', equipamiento: 'Barra' },
  { id: '5', nombre: 'Sentadilla libre', patron: 'rodilla_dominante', tipo: 'compuesto', tren: 'inferior', equipamiento: 'Peso corporal' },
];

describe('equipamientosPermitidos', () => {
  it('peso corporal solo peso corporal', () => {
    expect(equipamientosPermitidos('Peso corporal')).toEqual(['Peso corporal']);
  });
  it('casa con mancuernas = mancuerna + peso corporal', () => {
    expect(equipamientosPermitidos('Casa con mancuernas')).toEqual(['Mancuerna', 'Peso corporal']);
  });
  it('gimnasio = todo', () => {
    expect(equipamientosPermitidos('Gimnasio completo')).toContain('Barra');
  });
});

describe('adaptarEjercicio', () => {
  it('en gimnasio usa el prescrito tal cual', () => {
    expect(adaptarEjercicio('Press de banca', 'Gimnasio completo', lib)!.nombre).toBe('Press de banca');
  });
  it('en casa con mancuernas sustituye barra por mancuerna del mismo patrón', () => {
    expect(adaptarEjercicio('Press de banca', 'Casa con mancuernas', lib)!.nombre).toBe(
      'Press inclinado con mancuernas',
    );
  });
  it('en peso corporal sustituye por el de peso corporal', () => {
    expect(adaptarEjercicio('Press de banca', 'Peso corporal', lib)!.nombre).toBe('Flexiones');
    expect(adaptarEjercicio('Sentadilla con barra', 'Peso corporal', lib)!.nombre).toBe('Sentadilla libre');
  });
  it('no repite: con "usados", elige otra variante del mismo patrón', () => {
    const l: EjLib[] = [
      { id: 'a', nombre: 'Flexiones', patron: 'empuje_horizontal', tipo: 'compuesto', tren: 'superior', equipamiento: 'Peso corporal' },
      { id: 'b', nombre: 'Flexiones inclinadas', patron: 'empuje_horizontal', tipo: 'accesorio', tren: 'superior', equipamiento: 'Peso corporal' },
      { id: 'c', nombre: 'Press de banca', patron: 'empuje_horizontal', tipo: 'compuesto', tren: 'superior', equipamiento: 'Barra' },
    ];
    expect(adaptarEjercicio('Press de banca', 'Peso corporal', l, [])!.nombre).toBe('Flexiones');
    expect(adaptarEjercicio('Press de banca', 'Peso corporal', l, ['Flexiones'])!.nombre).toBe(
      'Flexiones inclinadas',
    );
  });

  it('si no hay sustituto para ese patrón, devuelve null (se omite)', () => {
    const soloGym: EjLib[] = [
      { id: '9', nombre: 'Jalón al pecho', patron: 'traccion_vertical', tipo: 'compuesto', tren: 'superior', equipamiento: 'Polea' },
    ];
    expect(adaptarEjercicio('Jalón al pecho', 'Peso corporal', soloGym)).toBeNull();
  });
});
