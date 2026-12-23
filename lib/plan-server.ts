import 'server-only';
import { armarPlan } from '@/engine/plan';
import { distribucionConcurrente, sesionesRunning, type SesionRunning } from '@/engine/running';
import { semanasHasta, planSemanaCarrera, type DistanciaCarrera } from '@/engine/plan-carrera';
import { adaptarEjercicio, type EjLib } from '@/engine/equipamiento';
import { armarFuerzaRunner } from '@/engine/fuerza-runner';
import type { Nivel, Sexo } from '@/engine/types';
import type { SupabaseClient } from '@supabase/supabase-js';

// Construye y persiste un plan para una semana dada. Reutilizado por:
//  - el coach ("Generar plan" semana 1; "Avanzar semana" N+1 con cargas heredadas)
//  - el arranque de principiante (auto-genera y activa la semana 1 sin cargas de testeo)
// Si estadoFinal = 'activo', archiva el plan activo previo y deja este activo.
export async function generarPlanInterno(
  supabase: SupabaseClient,
  clientId: string,
  semana: number,
  totalForzado: number | undefined,
  cargasOverride: Record<string, number | null> | undefined,
  estadoFinal: 'borrador' | 'activo' = 'borrador',
  comoCliente = false, // true: el propio cliente lo crea (vía RPC, por RLS)
): Promise<boolean> {
  const { data: det } = await supabase
    .from('client_details')
    .select('sexo, nivel, objetivo, dias_disponibles, equipamiento, carrera_distancia, carrera_fecha')
    .eq('id', clientId)
    .maybeSingle();
  if (!det?.sexo || !det?.nivel) return false;
  const equipo = (det.equipamiento as string | null) ?? 'Gimnasio completo';

  // Testeo: cargas iniciales + distancia del Cooper (para las zonas de running).
  const cargas: Record<string, number | null> = {};
  let cooperKm = 2.5; // fallback si no hay dato
  const { data: assess } = await supabase
    .from('assessments')
    .select('id, test_resistencia')
    .eq('client_id', clientId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (assess) {
    const tr = (assess.test_resistencia ?? {}) as { distancia_km?: number };
    if (tr.distancia_km) cooperKm = tr.distancia_km;
    const { data: st } = await supabase
      .from('strength_tests')
      .select('peso, exercises(nombre)')
      .eq('assessment_id', assess.id);
    for (const r of st ?? []) {
      const nombre = (r as unknown as { exercises: { nombre: string } | null }).exercises?.nombre;
      if (nombre) cargas[nombre] = (r as { peso: number | null }).peso;
    }
  }

  // Cargas heredadas de la semana anterior (para no perder el progreso al avanzar).
  if (cargasOverride) {
    for (const [k, v] of Object.entries(cargasOverride)) cargas[k] = v;
  }

  // Librería completa (para adaptar al equipo del cliente).
  const { data: exs } = await supabase
    .from('exercises')
    .select('id, nombre, patron, tipo, tren, equipamiento')
    .is('coach_id', null);
  const libreria = (exs ?? []) as EjLib[];

  // Objetivo -> cuántos días de fuerza y qué sesiones de running.
  const objetivo = det.objetivo ?? '';
  const dias = det.dias_disponibles ?? 4;
  const esCarrera = objetivo === 'Correr una carrera';
  const esRunningObj = esCarrera || objetivo === 'Mejorar mi running';

  let runs: SesionRunning[];
  let fuerzaCount: number;
  let splitLabel: string;
  let semanasTotal: number | null = null;

  if (esRunningObj) {
    fuerzaCount = 2; // fuerza complementaria para corredores
    if (esCarrera && det.carrera_fecha) {
      const total = totalForzado ?? semanasHasta(det.carrera_fecha as string);
      semanasTotal = total;
      const dist = (det.carrera_distancia as DistanciaCarrera | null) ?? '10K';
      const wk = planSemanaCarrera(semana, total, dist, cooperKm);
      runs = wk.sesiones;
      splitLabel = `Carrera ${dist} · sem ${semana}/${total} · ${wk.bloque}`;
    } else {
      runs = sesionesRunning(3, cooperKm);
      splitLabel = `Mejorar running · sem ${semana}`;
    }
  } else {
    const dist = distribucionConcurrente(objetivo, dias);
    runs = sesionesRunning(dist.running, cooperKm);
    fuerzaCount = dist.fuerza;
    splitLabel = `${dist.fuerza} fuerza + ${dist.running} running · sem ${semana}`;
  }

  // Fuerza: runners usan días específicos (bajo volumen); el resto, el split de gym.
  const diasFuerza = esRunningObj
    ? armarFuerzaRunner(det.nivel as Nivel, cargas)
    : armarPlan(det.sexo as Sexo, det.nivel as Nivel, semana, cargas).dias.slice(0, fuerzaCount);

  // Intercalar fuerza y running: F, R, F, R...
  type Item =
    | { kind: 'f'; dia: (typeof diasFuerza)[number] }
    | { kind: 'r'; run: (typeof runs)[number] };
  const orden: Item[] = [];
  let fi = 0;
  let ri = 0;
  while (fi < diasFuerza.length || ri < runs.length) {
    if (fi < diasFuerza.length) {
      orden.push({ kind: 'f', dia: diasFuerza[fi]! });
      fi++;
    }
    if (ri < runs.length) {
      orden.push({ kind: 'r', run: runs[ri]! });
      ri++;
    }
  }

  // Construir el payload de días/ejercicios SIN tocar la BD todavía (adaptando al equipo).
  const diasPayload = orden.map((item, i) => {
    if (item.kind === 'r') {
      return {
        nombre: item.run.titulo,
        orden: i,
        tipo: 'running',
        running: item.run as unknown,
        ejercicios: [] as Record<string, unknown>[],
      };
    }
    const dia = item.dia;
    const usados: string[] = [];
    const ejercicios = dia.items
      .map((it, j) => {
        // Adaptar al equipo del cliente (sustituye por patrón si hace falta, sin repetir).
        const elegido = adaptarEjercicio(it.nombre, equipo, libreria, usados);
        if (!elegido) return null;
        usados.push(elegido.nombre);
        const mismoEjercicio = elegido.nombre === it.nombre;
        return {
          exercise_id: elegido.id,
          orden: j,
          series_objetivo: it.series,
          rep_min: it.repMin,
          rep_max: it.repMax,
          rir_objetivo: it.rir,
          carga_actual: mismoEjercicio ? it.carga : null, // sustituto -> sin carga del testeo
          bloque: it.bloque,
          agrupacion: it.agrupacion,
          descanso_seg: it.descansoSeg,
          metodo: it.metodo ?? null,
        } as Record<string, unknown>;
      })
      .filter((x): x is Record<string, unknown> => x !== null);
    return { nombre: dia.nombre, orden: i, tipo: 'fuerza', running: null as unknown, ejercicios };
  });

  // --- Persistir ---
  // El propio cliente no tiene permiso de escritura sobre plans/workout_days/day_exercises
  // (RLS: solo el coach). Para el arranque de principiante usamos una función SECURITY
  // DEFINER que crea el plan SOLO para quien llama.
  if (comoCliente) {
    const { error } = await supabase.rpc('crear_plan_para_mi', {
      p_split: splitLabel,
      p_semana: semana,
      p_semanas_total: semanasTotal,
      p_dias: diasPayload,
    });
    return !error;
  }

  // Coach: inserts directos (tiene permiso es_coach_de sobre su cliente).
  await supabase.from('plans').delete().eq('client_id', clientId).eq('estado', 'borrador');
  if (estadoFinal === 'activo') {
    await supabase
      .from('plans')
      .update({ estado: 'archivado' })
      .eq('client_id', clientId)
      .eq('estado', 'activo');
  }

  const { data: planRow } = await supabase
    .from('plans')
    .insert({
      client_id: clientId,
      split: splitLabel,
      bloque: 1,
      semana,
      semanas_total: semanasTotal,
      estado: estadoFinal,
    })
    .select('id')
    .single();
  if (!planRow) return false;

  for (const d of diasPayload) {
    const { data: wd } = await supabase
      .from('workout_days')
      .insert({ plan_id: planRow.id, nombre: d.nombre, orden: d.orden, tipo: d.tipo, running: d.running })
      .select('id')
      .single();
    if (!wd) continue;
    if (d.ejercicios.length) {
      await supabase
        .from('day_exercises')
        .insert(d.ejercicios.map((e) => ({ ...e, workout_day_id: wd.id, tecnica_aprobada: false })));
    }
  }

  return true;
}
