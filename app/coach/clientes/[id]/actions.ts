'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { evaluarAvance } from '@/engine/avance';
import { generarPlanInterno } from '@/lib/plan-server';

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
