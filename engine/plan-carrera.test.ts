import { describe, it, expect } from 'vitest';
import { semanasHasta, bloquesDeSemanas, planSemanaCarrera } from './plan-carrera';

describe('semanasHasta', () => {
  it('cuenta las semanas hasta la carrera', () => {
    const hoy = new Date('2026-01-01T00:00:00Z');
    expect(semanasHasta('2026-02-26', hoy)).toBe(8); // 56 días
  });
  it('nunca menos de 1', () => {
    expect(semanasHasta('2020-01-01')).toBe(1);
  });
});

describe('bloquesDeSemanas', () => {
  it('reparte en Base/Construcción/Específico/Taper y termina en Taper', () => {
    const b = bloquesDeSemanas(12);
    expect(b).toHaveLength(12);
    expect(b[0]).toBe('Base');
    expect(b[11]).toBe('Taper');
    expect(b).toContain('Construcción');
    expect(b).toContain('Específico');
  });
});

describe('planSemanaCarrera', () => {
  const total = 12;
  it('la calidad cambia según el bloque (especificidad creciente)', () => {
    expect(planSemanaCarrera(1, total, '10K', 2).bloque).toBe('Base');
    expect(planSemanaCarrera(1, total, '10K', 2).sesiones[1]!.titulo).toContain('Tempo');
    expect(planSemanaCarrera(5, total, '10K', 2).sesiones[1]!.titulo).toContain('Intervalos');
    expect(planSemanaCarrera(9, total, '10K', 2).sesiones[1]!.titulo).toContain('Ritmo');
  });

  it('la última semana (taper) no incluye rodaje largo', () => {
    const s = planSemanaCarrera(12, total, '10K', 2);
    expect(s.bloque).toBe('Taper');
    expect(s.sesiones).toHaveLength(2);
  });

  it('semana de descarga cada 4 (fuera de taper)', () => {
    expect(planSemanaCarrera(4, total, '10K', 2).descarga).toBe(true);
    expect(planSemanaCarrera(3, total, '10K', 2).descarga).toBe(false);
  });
});
