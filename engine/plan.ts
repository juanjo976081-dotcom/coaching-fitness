// Arma el plan inicial a partir del nivel y las cargas del testeo, aplicando
// los principios: ondulación (zona por día), individualización (volumen por
// nivel + cargas propias) y supercompensación (descarga por semana).
//
// Estructura de cada día:
//  - El COMPUESTO PRINCIPAL de cada músculo va en SERIES SOLAS con descanso
//    largo (fuerza, para progresar en el básico).
//  - Los ACCESORIOS se agrupan en BI-SERIES con descanso corto.

import { CONFIG_MOTOR } from './config';
import { esSemanaDescarga } from './prescribe';
import { PLANTILLAS, ZONAS, type Zona } from './plantillas';
import type { Nivel, Sexo } from './types';

export type Agrupacion = 'solo' | 'biserie';

export interface ItemGenerado {
  nombre: string;
  rol: 'principal' | 'accesorio';
  bloque: string; // "A", "B" (solos) o "C1","C2" (bi-serie C)
  agrupacion: Agrupacion;
  series: number;
  repMin: number;
  repMax: number;
  rir: number;
  carga: number | null;
  descansoSeg: number;
  metodo?: 'cluster';
}

export interface DiaGenerado {
  nombre: string;
  zona: Zona;
  items: ItemGenerado[];
}

export interface PlanGenerado {
  sexo: Sexo;
  nivel: Nivel;
  semana: number;
  descarga: boolean;
  dias: DiaGenerado[];
}

const LETRAS = 'ABCDEFGHIJ';

function seriesPorNivel(base: number, nivel: Nivel): number {
  const offset = nivel === 'principiante' ? -1 : nivel === 'avanzado' ? 1 : 0;
  return Math.max(2, base + offset);
}

function descansoPrincipal(zona: Zona, config = CONFIG_MOTOR): number {
  if (zona === 'fuerza') return config.descansoSeg.principalFuerza;
  if (zona === 'hipertrofia') return config.descansoSeg.principalHipertrofia;
  return config.descansoSeg.principalMetabolico;
}

export function armarPlan(
  sexo: Sexo,
  nivel: Nivel,
  semana: number,
  cargas: Record<string, number | null>,
  config = CONFIG_MOTOR,
): PlanGenerado {
  const descarga = esSemanaDescarga(semana, config);

  const dias: DiaGenerado[] = PLANTILLAS[sexo].map((dia) => {
    const zonaDosis = ZONAS[dia.zona];
    const principales = dia.items.filter((i) => i.rol === 'principal');
    const accesorios = dia.items.filter((i) => i.rol === 'accesorio');
    let letra = 0;

    const serie = (base: number): number => {
      let s = seriesPorNivel(base, nivel);
      if (descarga) s = Math.max(1, Math.round(s * (1 - config.descarga.reduccionVolumen)));
      return s;
    };

    const items: ItemGenerado[] = [];

    // Principales: series solas, descanso largo, siguen la zona del día.
    for (const it of principales) {
      const metodo: 'cluster' | undefined =
        nivel === 'avanzado' && dia.zona === 'fuerza' ? 'cluster' : undefined;
      items.push({
        nombre: it.nombre,
        rol: 'principal',
        bloque: LETRAS[letra]!,
        agrupacion: 'solo',
        series: serie(it.seriesBase),
        repMin: zonaDosis.repMin,
        repMax: zonaDosis.repMax,
        rir: zonaDosis.rir,
        carga: cargas[it.nombre] ?? null,
        descansoSeg: descansoPrincipal(dia.zona, config),
        metodo,
      });
      letra++;
    }

    // Accesorios: agrupados en bi-series (de a dos), descanso corto.
    for (let k = 0; k < accesorios.length; k += 2) {
      const par = accesorios.slice(k, k + 2);
      const bl = LETRAS[letra]!;
      letra++;
      par.forEach((it, idx) => {
        const esBiserie = par.length === 2;
        items.push({
          nombre: it.nombre,
          rol: 'accesorio',
          bloque: esBiserie ? `${bl}${idx + 1}` : bl,
          agrupacion: esBiserie ? 'biserie' : 'solo',
          series: serie(it.seriesBase),
          repMin: ZONAS.metabolico.repMin,
          repMax: ZONAS.metabolico.repMax,
          rir: ZONAS.metabolico.rir,
          carga: cargas[it.nombre] ?? null,
          descansoSeg: !esBiserie
            ? config.descansoSeg.accesorioSolo
            : idx === 0
              ? config.descansoSeg.biserieTransicion
              : config.descansoSeg.biserie,
        });
      });
    }

    return { nombre: dia.nombre, zona: dia.zona, items };
  });

  return { sexo, nivel, semana, descarga, dias };
}
