'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { armarPlan } from '@/engine/plan';
import { distribucionConcurrente, sesionesRunning, type SesionRunning } from '@/engine/running';
import { semanasHasta, planSemanaCarrera, type DistanciaCarrera } from '@/engine/plan-carrera';
import { adaptarEjercicio, type EjLib } from '@/engine/equipamiento';
import { armarFuerzaRunner } from '@/engine/fuerza-runner';
import { evaluarAvance } from '@/engine/avance';
import type { Nivel, Sexo } from '@/engine/types';
import type { SupabaseClient } from '@supabase/supabase-js';

export async function guardarRevision(formData: FormData): Promise<void> {
  const clientId = String(formData.get('client_id') ?? '');
  const assessmentId = String(formData.get('assessment_id') ?? '');
  const nivel = String(formData.get('nivel') ?? '');
  const notas = String(formData.get('notas') ?? '').trim();
  if (!clientId || !assessmentId || !nivel) return;

  const supabase = await createClient();

  await supabase
    .from('assessments')
    .update({ estado: 'revisado', nivel_resultado: nivel, notas_coach: notas || null })
    .eq('id', assessmentId);

  await supabase.from('client_details').update({ nivel }).eq('id', clientId);

  revalidatePath(`/coach/clientes/${clientId}`);
  redirect(`/coach/clientes/${clientId}`);
}

// Construye y persiste un plan (borrador) para una semana dada. Reutilizado por
// "Generar plan" (semana 1) y "Avanzar semana" (semana N+1, con cargas heredadas).
async function generarPlanInterno(
  supabase: SupabaseClient,
  clientId: string,
  semana: number,
  totalForzado: number | undefined,
  cargasOverride: Record<string, number | null> | undefined,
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

  // Borrar borradores previos para no duplicar.
  await supabase.from('plans').delete().eq('client_id', clientId).eq('estado', 'borrador');

  const { data: planRow } = await supabase
    .from('plans')
    .insert({
      client_id: clientId,
      split: splitLabel,
      bloque: 1,
      semana,
      semanas_total: semanasTotal,
      estado: 'borrador',
    })
    .select('id')
    .single();
  if (!planRow) return false;

  for (let i = 0; i < orden.length; i++) {
    const item = orden[i]!;

    if (item.kind === 'r') {
      await supabase.from('workout_days').insert({
        plan_id: planRow.id,
        nombre: item.run.titulo,
        orden: i,
        tipo: 'running',
        running: item.run,
      });
      continue;
    }

    const dia = item.dia;
    const { data: wd } = await supabase
      .from('workout_days')
      .insert({ plan_id: planRow.id, nombre: dia.nombre, orden: i, tipo: 'fuerza' })
      .select('id')
      .single();
    if (!wd) continue;

    const usados: string[] = [];
    const filas = dia.items
      .map((it, j) => {
        // Adaptar el ejercicio al equipo del cliente (sustituye por patrón si hace falta,
        // sin repetir lo ya usado ese día).
        const elegido = adaptarEjercicio(it.nombre, equipo, libreria, usados);
        if (!elegido) return null; // sin opción para ese patrón/equipo -> se omite
        usados.push(elegido.nombre);
        const mismoEjercicio = elegido.nombre === it.nombre;
        return {
          workout_day_id: wd.id,
          exercise_id: elegido.id,
          orden: j,
          series_objetivo: it.series,
          rep_min: it.repMin,
          rep_max: it.repMax,
          rir_objetivo: it.rir,
          carga_actual: mismoEjercicio ? it.carga : null, // si es sustituto, sin carga del testeo
          tecnica_aprobada: false,
          bloque: it.bloque,
          agrupacion: it.agrupacion,
          descanso_seg: it.descansoSeg,
          metodo: it.metodo ?? null,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);

    if (filas.length) await supabase.from('day_exercises').insert(filas);
  }

  return true;
}

// "Generar plan" (semana 1, borrador).
export async function generarPlan(formData: FormData): Promise<void> {
  const clientId = String(formData.get('client_id') ?? '');
  if (!clientId) return;
  const supabase = await createClient();
  await generarPlanInterno(supabase, clientId, 1, undefined, undefined);
  revalidatePath(`/coach/clientes/${clientId}`);
  redirect(`/coach/clientes/${clientId}`);
}

// "Avanzar semana": si la asistencia alcanza, crea la semana siguiente (borrador,
// con las cargas heredadas); si no, mantiene la semana. No avanza a ciegas.
export async function avanzarSemana(formData: FormData): Promise<void> {
  const clientId = String(formData.get('client_id') ?? '');
  if (!clientId) return;
  const supabase = await createClient();

  const { data: plan } = await supabase
    .from('plans')
    .select('id, semana, semanas_total, workout_days(id)')
    .eq('client_id', clientId)
    .eq('estado', 'activo')
    .limit(1)
    .maybeSingle();
  if (!plan) redirect(`/coach/clientes/${clientId}?avance=sinplan`);

  const dias = (plan.workout_days ?? []) as { id: string }[];
  const objetivoDias = dias.length;

  // Asistencia de los últimos 7 días.
  const hace7 = new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10);
  const { data: asis } = await supabase
    .from('asistencias')
    .select('fecha')
    .eq('client_id', clientId)
    .eq('asistio', true)
    .gte('fecha', hace7);
  const entrenados = (asis ?? []).length;

  const res = evaluarAvance(
    plan.semana as number,
    (plan.semanas_total as number | null) ?? null,
    entrenados,
    objetivoDias,
  );
  if (res !== 'avanzar') {
    revalidatePath(`/coach/clientes/${clientId}`);
    redirect(`/coach/clientes/${clientId}?avance=${res}`);
  }

  // Heredar cargas actuales del plan vigente (para no perder progreso).
  const cargasOverride: Record<string, number | null> = {};
  if (dias.length) {
    const { data: de } = await supabase
      .from('day_exercises')
      .select('carga_actual, exercises(nombre)')
      .in(
        'workout_day_id',
        dias.map((d) => d.id),
      );
    for (const r of de ?? []) {
      const n = (r as unknown as { exercises: { nombre: string } | null }).exercises?.nombre;
      const c = (r as { carga_actual: number | null }).carga_actual;
      if (n && c != null) cargasOverride[n] = c;
    }
  }

  const ok = await generarPlanInterno(
    supabase,
    clientId,
    (plan.semana as number) + 1,
    (plan.semanas_total as number | null) ?? undefined,
    cargasOverride,
  );

  revalidatePath(`/coach/clientes/${clientId}`);
  redirect(`/coach/clientes/${clientId}?avance=${ok ? 'ok' : 'error'}`);
}

// Aprueba una propuesta de progresión: aplica la carga al ejercicio del plan.
export async function aprobarPropuesta(formData: FormData): Promise<void> {
  const clientId = String(formData.get('client_id') ?? '');
  const proposalId = String(formData.get('proposal_id') ?? '');
  const dayExerciseId = String(formData.get('day_exercise_id') ?? '');
  const cargaStr = String(formData.get('carga_final') ?? '').trim();
  if (!clientId || !proposalId || !dayExerciseId) return;
  const cargaFinal = cargaStr === '' ? null : Number(cargaStr);

  const supabase = await createClient();

  if (cargaFinal != null && !Number.isNaN(cargaFinal)) {
    await supabase.from('day_exercises').update({ carga_actual: cargaFinal }).eq('id', dayExerciseId);
  }
  await supabase
    .from('progression_proposals')
    .update({
      estado: 'aprobada',
      resolved_at: new Date().toISOString(),
      ajuste_coach: cargaFinal != null ? { carga_final: cargaFinal } : null,
    })
    .eq('id', proposalId);

  revalidatePath(`/coach/clientes/${clientId}`);
  redirect(`/coach/clientes/${clientId}`);
}

// Rechaza una propuesta (no cambia el plan).
export async function rechazarPropuesta(formData: FormData): Promise<void> {
  const clientId = String(formData.get('client_id') ?? '');
  const proposalId = String(formData.get('proposal_id') ?? '');
  if (!clientId || !proposalId) return;
  const supabase = await createClient();
  await supabase
    .from('progression_proposals')
    .update({ estado: 'rechazada', resolved_at: new Date().toISOString() })
    .eq('id', proposalId);
  revalidatePath(`/coach/clientes/${clientId}`);
  redirect(`/coach/clientes/${clientId}`);
}

// Aprueba una solicitud de cambio de perfil: aplica los nuevos datos a client_details.
// El cambio recién afecta el plan cuando el coach lo regenera/avanza.
export async function aprobarCambioPerfil(formData: FormData): Promise<void> {
  const clientId = String(formData.get('client_id') ?? '');
  const cambioId = String(formData.get('cambio_id') ?? '');
  if (!clientId || !cambioId) return;

  const supabase = await createClient();

  const { data: c } = await supabase
    .from('cambios_perfil')
    .select('objetivo, dias_disponibles, equipamiento, lesiones, carrera_distancia, carrera_fecha, estado')
    .eq('id', cambioId)
    .eq('client_id', clientId)
    .maybeSingle();
  if (!c || c.estado !== 'pendiente') {
    redirect(`/coach/clientes/${clientId}`);
  }

  const esCarrera = (c.objetivo as string | null) === 'Correr una carrera';
  await supabase
    .from('client_details')
    .update({
      objetivo: c.objetivo,
      dias_disponibles: c.dias_disponibles,
      equipamiento: c.equipamiento,
      lesiones: c.lesiones,
      carrera_distancia: esCarrera ? c.carrera_distancia : null,
      carrera_fecha: esCarrera ? c.carrera_fecha : null,
    })
    .eq('id', clientId);

  await supabase
    .from('cambios_perfil')
    .update({ estado: 'aprobada', resolved_at: new Date().toISOString() })
    .eq('id', cambioId);

  revalidatePath(`/coach/clientes/${clientId}`);
  redirect(`/coach/clientes/${clientId}?cambio=aprobado`);
}

// Rechaza una solicitud de cambio de perfil (no toca los datos del cliente).
export async function rechazarCambioPerfil(formData: FormData): Promise<void> {
  const clientId = String(formData.get('client_id') ?? '');
  const cambioId = String(formData.get('cambio_id') ?? '');
  if (!clientId || !cambioId) return;
  const supabase = await createClient();
  await supabase
    .from('cambios_perfil')
    .update({ estado: 'rechazada', resolved_at: new Date().toISOString() })
    .eq('id', cambioId)
    .eq('client_id', clientId);
  revalidatePath(`/coach/clientes/${clientId}`);
  redirect(`/coach/clientes/${clientId}?cambio=rechazado`);
}

// Activa el plan (y archiva cualquier otro activo del cliente).
export async function activarPlan(formData: FormData): Promise<void> {
  const clientId = String(formData.get('client_id') ?? '');
  const planId = String(formData.get('plan_id') ?? '');
  if (!clientId || !planId) return;
  const supabase = await createClient();

  await supabase
    .from('plans')
    .update({ estado: 'archivado' })
    .eq('client_id', clientId)
    .eq('estado', 'activo');
  await supabase.from('plans').update({ estado: 'activo' }).eq('id', planId);

  revalidatePath(`/coach/clientes/${clientId}`);
  redirect(`/coach/clientes/${clientId}`);
}
