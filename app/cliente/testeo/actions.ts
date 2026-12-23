'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';
import { generarPlanInterno } from '@/lib/plan-server';

export interface EstadoForm {
  error?: string;
}

const PATRONES = [
  'rodilla_dominante',
  'bisagra_cadera',
  'empuje_horizontal',
  'empuje_vertical',
  'traccion_vertical',
  'traccion_horizontal',
] as const;

export async function guardarTesteo(
  _prev: EstadoForm | null,
  formData: FormData,
): Promise<EstadoForm> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const modo = String(formData.get('modo') ?? 'completo');
  const esPrincipiante = modo === 'principiante';

  // Adaptar según objetivo (igual que el formulario).
  const { data: det } = await supabase
    .from('client_details')
    .select('objetivo')
    .eq('id', user.id)
    .maybeSingle();
  const objetivo = (det?.objetivo as string | null) ?? '';
  const esRunning = objetivo === 'Correr una carrera' || objetivo === 'Mejorar mi running';
  const esGymPuro = objetivo === 'Ganar músculo';
  // En modo principiante nunca pedimos fuerza (todavía no sabe los movimientos).
  const mostrarFuerza = !esPrincipiante && !esRunning;
  const mostrarCooper = !esGymPuro;

  const numero = (k: string): number | null => {
    const v = formData.get(k);
    if (v == null || String(v).trim() === '') return null;
    const n = Number(v);
    return Number.isNaN(n) ? null : n;
  };

  // --- Medidas ---
  const peso = numero('peso');
  const estatura = numero('estatura');
  if (peso == null || estatura == null) {
    return { error: 'El peso y la estatura son obligatorios.' };
  }
  const mediciones = {
    peso,
    estatura,
    cintura: numero('cintura'),
    cadera: numero('cadera'),
    pecho: numero('pecho'),
    brazo: numero('brazo'),
    muslo: numero('muslo'),
  };

  // --- Cooper (solo si aplica al objetivo) ---
  let testResistencia: Record<string, number | string | null> | null = null;
  if (mostrarCooper) {
    const distanciaKm = numero('cooper_distancia');
    if (distanciaKm == null || distanciaKm <= 0) {
      return { error: 'Falta la distancia del test de Cooper (km en 12 min).' };
    }
    const ritmoDec = 12 / distanciaKm; // min por km
    const ritMin = Math.floor(ritmoDec);
    const ritSeg = Math.round((ritmoDec - ritMin) * 60);
    const ritmoTxt = `${ritMin}:${String(ritSeg).padStart(2, '0')}`; // mm:ss /km
    testResistencia = {
      tipo: 'cooper_12min',
      distancia_km: distanciaKm,
      ritmo_min_km: Math.round(ritmoDec * 100) / 100,
      ritmo_txt: ritmoTxt,
      fc_final: numero('cooper_fc'),
    };
  }

  // --- Fuerza por RIR (solo si aplica al objetivo) ---
  const fuerza = mostrarFuerza
    ? PATRONES.map((p) => ({
        patron: p,
        exercise_id: String(formData.get(`ex_${p}`) ?? '') || null,
        peso: numero(`peso_${p}`),
        reps: numero(`reps_${p}`),
        rir: numero(`rir_${p}`),
      }))
    : [];
  if (mostrarFuerza) {
    for (const f of fuerza) {
      if (f.peso == null || f.reps == null || f.rir == null) {
        return { error: 'Completá peso, reps y RIR en los ejercicios de fuerza.' };
      }
    }
  }

  // --- Guardar: assessment (+ strength_tests si hubo fuerza) ---
  const { data: assessment, error: errA } = await supabase
    .from('assessments')
    .insert({
      client_id: user.id,
      mediciones,
      test_resistencia: testResistencia,
      estado: esPrincipiante ? 'revisado' : 'pendiente',
      nivel_resultado: esPrincipiante ? 'principiante' : null,
    })
    .select('id')
    .single();
  if (errA || !assessment) return { error: errA?.message ?? 'No se pudo guardar el testeo.' };

  if (fuerza.length > 0) {
    const filas = fuerza.map((f) => ({
      assessment_id: assessment.id,
      patron: f.patron,
      exercise_id: f.exercise_id,
      peso: f.peso,
      reps: f.reps,
      rir: f.rir,
    }));
    const { error: errS } = await supabase.from('strength_tests').insert(filas);
    if (errS) return { error: errS.message };
  }

  // Principiante: nivel por defecto + rutina de arranque activa al toque (sin pesos;
  // los cargará en su primera semana). El coach la puede refinar después.
  if (esPrincipiante) {
    await supabase.from('client_details').update({ nivel: 'principiante' }).eq('id', user.id);
    await generarPlanInterno(supabase, user.id, 1, undefined, undefined, 'activo', true);
    revalidatePath('/cliente', 'layout');
    redirect('/cliente?arranque=1');
  }

  revalidatePath('/cliente', 'layout');
  redirect('/cliente');
}
