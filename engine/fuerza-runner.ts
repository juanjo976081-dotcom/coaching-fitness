// Fuerza complementaria PARA runners: 2 días full-body de bajo volumen,
// enfocados en fuerza (compuestos pesados) + unilateral + core + gemelo,
// para potenciar la carrera sin interferir con el volumen de running.

import { CONFIG_MOTOR } from './config';
import { ZONAS } from './plantillas';
import type { DiaGenerado, ItemGenerado } from './plan';
import type { Nivel } from './types';

interface ItemRunner {
  nombre: string;
  rol: 'principal' | 'accesorio';
}

const DIAS_RUNNER: { nombre: string; items: ItemRunner[] }[] = [
  {
    nombre: 'Fuerza runner A',
    items: [
      { nombre: 'Sentadilla con barra', rol: 'principal' },
      { nombre: 'Peso muerto rumano', rol: 'principal' },
      { nombre: 'Zancadas caminando', rol: 'accesorio' },
      { nombre: 'Elevación de gemelos', rol: 'accesorio' },
      { nombre: 'Plancha', rol: 'accesorio' },
    ],
  },
  {
    nombre: 'Fuerza runner B',
    items: [
      { nombre: 'Hip thrust', rol: 'principal' },
      { nombre: 'Sentadilla búlgara', rol: 'principal' },
      { nombre: 'Puente de glúteo en suelo', rol: 'accesorio' },
      { nombre: 'Elevación de gemelos', rol: 'accesorio' },
      { nombre: 'Elevación de piernas colgado', rol: 'accesorio' },
    ],
  },
];

/** Dos días de fuerza para runners (bajo volumen, compuestos en fuerza). */
export function armarFuerzaRunner(
  nivel: Nivel,
  cargas: Record<string, number | null>,
  config = CONFIG_MOTOR,
): DiaGenerado[] {
  const seriesPrincipal = nivel === 'avanzado' ? 4 : 3; // bajo volumen para no interferir
  const seriesAccesorio = 2;

  return DIAS_RUNNER.map((d) => {
    const letras = 'ABCDEFGH';
    let letra = 0;
    const items: ItemGenerado[] = d.items.map((it) => {
      const principal = it.rol === 'principal';
      const dosis = principal ? ZONAS.fuerza : ZONAS.metabolico;
      const item: ItemGenerado = {
        nombre: it.nombre,
        rol: it.rol,
        bloque: letras[letra]!,
        agrupacion: 'solo',
        series: principal ? seriesPrincipal : seriesAccesorio,
        repMin: dosis.repMin,
        repMax: dosis.repMax,
        rir: dosis.rir,
        carga: cargas[it.nombre] ?? null,
        descansoSeg: principal
          ? config.descansoSeg.principalFuerza
          : config.descansoSeg.accesorioSolo,
      };
      letra++;
      return item;
    });
    return { nombre: d.nombre, zona: 'fuerza', items };
  });
}
