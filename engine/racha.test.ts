import { describe, it, expect } from 'vitest';
import { calcularRacha } from './racha';

const hoy = new Date('2026-12-22T12:00:00Z');

describe('calcularRacha', () => {
  it('entrenó hoy y ayer -> 2', () => {
    expect(
      calcularRacha([
        { fecha: '2026-12-22', asistio: true },
        { fecha: '2026-12-21', asistio: true },
      ], hoy),
    ).toBe(2);
  });

  it('hoy aún sin marcar pero ayer entrenó -> 1 (gracia de hoy)', () => {
    expect(calcularRacha([{ fecha: '2026-12-21', asistio: true }], hoy)).toBe(1);
  });

  it('un día de descanso en medio no corta la racha', () => {
    expect(
      calcularRacha([
        { fecha: '2026-12-22', asistio: true },
        { fecha: '2026-12-21', asistio: false }, // descanso
        { fecha: '2026-12-20', asistio: true },
      ], hoy),
    ).toBe(2);
  });

  it('un hueco (día sin registro) corta la racha', () => {
    expect(
      calcularRacha([
        { fecha: '2026-12-22', asistio: true },
        // 21 sin registro
        { fecha: '2026-12-20', asistio: true },
      ], hoy),
    ).toBe(1);
  });

  it('sin registros recientes -> 0', () => {
    expect(calcularRacha([{ fecha: '2026-12-01', asistio: true }], hoy)).toBe(0);
  });
});
