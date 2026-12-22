'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { evaluarEjercicio } from '@/engine/progress';
import type { EvaluacionEntrada, TipoEjercicio, Tren } from '@/engine/types';

export interface EstadoForm {
  error?: string;
  ok?: string;
}

interface FilaEjercicio {
  id: string;
  series_objetivo: number;
  rep_min: number;
  rep_max: number;
  rir_objetivo: number;
  carga_actual: number | null;
  tecnica_aprobada: boolean;
  exercises: { tipo: TipoEjercicio; tren: Tren | null } | null;
}

export async function registrarSesion(
  _prev: EstadoForm | null,
  formData: FormData,
): Promise<EstadoForm> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const workoutDayId = String(formData.get('workout_day_id') ?? '');
  if (!workoutDayId) return { error: 'Falta el día de entreno.' };

  // Ejercicios del día (con tipo/tren para el motor). RLS valida que sea su plan.
  const { data: ejsRaw } = await supabase
    .from('day_exercises')
    .select('id, series_objetivo, rep_min, rep_max, rir_objetivo, carga_actual, tecnica_aprobada, exercises(tipo, tren)')
    .eq('workout_day_id', workoutDayId);
  const ejercicios = (ejsRaw ?? []) as unknown as FilaEjercicio[];
  if (ejercicios.length === 0) return { error: 'No se encontraron ejercicios del día.' };

  // Semanas entrenando (factor de confianza del motor).
  const { data: det } = await supabase
    .from('client_details')
    .select('created_at')
    .eq('id', user.id)
    .maybeSingle();
  const inicio = det?.created_at ? new Date(det.created_at as string) : new Date();
  const semanasEntrenando = Math.max(0, Math.floor((Date.now() - inicio.getTime()) / (7 * 864e5)));

  const numero = (k: string): number | null => {
    const v = formData.get(k);
    if (v == null || String(v).trim() === '') return null;
    const n = Number(v);
    return Number.isNaN(n) ? null : n;
  };

  // Crear la sesión.
  const { data: sesion, error: errS } = await supabase
    .from('logged_sessions')
    .insert({ client_id: user.id, workout_day_id: workoutDayId })
    .select('id')
    .single();
  if (errS || !sesion) return { error: errS?.message ?? 'No se pudo crear la sesión.' };

  let algo = false;

  for (const e of ejercicios) {
    // Leer las series registradas de este ejercicio.
    const sets: { reps: number; rir: number }[] = [];
    let pesoPrimero: number | null = null;
    for (let i = 0; i < e.series_objetivo; i++) {
      const peso = numero(`peso_${e.id}_${i}`);
      const reps = numero(`reps_${e.id}_${i}`);
      const rir = numero(`rir_${e.id}_${i}`);
      if (reps == null) continue; // serie vacía
      if (pesoPrimero == null && peso != null) pesoPrimero = peso;
      sets.push({ reps, rir: rir ?? 0 });

      await supabase.from('logged_sets').insert({
        logged_session_id: sesion.id,
        day_exercise_id: e.id,
        nro_serie: i + 1,
        peso,
        reps,
        rir,
      });
    }

    if (sets.length === 0) continue;
    algo = true;

    // Evaluar con el motor -> propuesta.
    const cargaActual = pesoPrimero ?? e.carga_actual ?? 0;
    const entrada: EvaluacionEntrada = {
      cargaActual,
      tipo: e.exercises?.tipo ?? 'accesorio',
      tren: e.exercises?.tren ?? 'superior',
      repMin: e.rep_min,
      repMax: e.rep_max,
      rirObjetivo: e.rir_objetivo,
      series: sets,
      tecnicaAprobada: e.tecnica_aprobada,
      semanasEntrenando,
    };
    const prop = evaluarEjercicio(entrada);

    await supabase.from('progression_proposals').insert({
      logged_session_id: sesion.id,
      day_exercise_id: e.id,
      client_id: user.id,
      tipo: prop.tipo,
      carga_actual: prop.cargaActual,
      carga_propuesta: prop.cargaPropuesta,
      rep_objetivo_nuevo: prop.repObjetivoNuevo,
      razon: prop.razon,
      frenos: prop.frenos,
      estado: 'pendiente',
    });
  }

  if (!algo) return { error: 'Registrá al menos una serie (reps) antes de enviar.' };

  revalidatePath('/cliente', 'layout');
  redirect('/cliente?sesion=ok');
}
