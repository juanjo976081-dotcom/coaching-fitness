'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { armarPlan } from '@/engine/plan';
import type { Nivel, Sexo } from '@/engine/types';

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

// Genera el plan de gym (borrador) a partir del nivel y las cargas del testeo.
export async function generarPlan(formData: FormData): Promise<void> {
  const clientId = String(formData.get('client_id') ?? '');
  if (!clientId) return;
  const supabase = await createClient();

  const { data: det } = await supabase
    .from('client_details')
    .select('sexo, nivel')
    .eq('id', clientId)
    .maybeSingle();
  if (!det?.sexo || !det?.nivel) return;

  // Cargas iniciales (de los 6 básicos del testeo).
  const cargas: Record<string, number | null> = {};
  const { data: assess } = await supabase
    .from('assessments')
    .select('id')
    .eq('client_id', clientId)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (assess) {
    const { data: st } = await supabase
      .from('strength_tests')
      .select('peso, exercises(nombre)')
      .eq('assessment_id', assess.id);
    for (const r of st ?? []) {
      const nombre = (r as unknown as { exercises: { nombre: string } | null }).exercises?.nombre;
      if (nombre) cargas[nombre] = (r as { peso: number | null }).peso;
    }
  }

  // Mapa nombre -> id de la librería.
  const { data: exs } = await supabase.from('exercises').select('id, nombre').is('coach_id', null);
  const idPorNombre = new Map((exs ?? []).map((e) => [e.nombre as string, e.id as string]));

  const plan = armarPlan(det.sexo as Sexo, det.nivel as Nivel, 1, cargas);

  // Borrar borradores previos para no duplicar.
  await supabase.from('plans').delete().eq('client_id', clientId).eq('estado', 'borrador');

  const { data: planRow } = await supabase
    .from('plans')
    .insert({
      client_id: clientId,
      split: det.sexo === 'hombre' ? 'Push/Pull/Leg/Full Body' : '5 días',
      bloque: 1,
      semana: 1,
      estado: 'borrador',
    })
    .select('id')
    .single();
  if (!planRow) return;

  for (let i = 0; i < plan.dias.length; i++) {
    const dia = plan.dias[i]!;
    const { data: wd } = await supabase
      .from('workout_days')
      .insert({ plan_id: planRow.id, nombre: dia.nombre, orden: i })
      .select('id')
      .single();
    if (!wd) continue;

    const filas = dia.items
      .map((it, j) => {
        const exId = idPorNombre.get(it.nombre);
        if (!exId) return null;
        return {
          workout_day_id: wd.id,
          exercise_id: exId,
          orden: j,
          series_objetivo: it.series,
          rep_min: it.repMin,
          rep_max: it.repMax,
          rir_objetivo: it.rir,
          carga_actual: it.carga,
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

  revalidatePath(`/coach/clientes/${clientId}`);
  redirect(`/coach/clientes/${clientId}`);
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
