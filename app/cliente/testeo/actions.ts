'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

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

  // --- Cooper (12 min, en km) -> derivamos el ritmo promedio ---
  const distanciaKm = numero('cooper_distancia');
  if (distanciaKm == null || distanciaKm <= 0) {
    return { error: 'Falta la distancia del test de Cooper (km en 12 min).' };
  }
  const ritmoDec = 12 / distanciaKm; // min por km
  const ritMin = Math.floor(ritmoDec);
  const ritSeg = Math.round((ritmoDec - ritMin) * 60);
  const ritmoTxt = `${ritMin}:${String(ritSeg).padStart(2, '0')}`; // mm:ss /km
  const testResistencia = {
    tipo: 'cooper_12min',
    distancia_km: distanciaKm,
    ritmo_min_km: Math.round(ritmoDec * 100) / 100,
    ritmo_txt: ritmoTxt,
    fc_final: numero('cooper_fc'),
  };

  // --- Fuerza por RIR (6 patrones) ---
  const fuerza = PATRONES.map((p) => ({
    patron: p,
    exercise_id: String(formData.get(`ex_${p}`) ?? '') || null,
    peso: numero(`peso_${p}`),
    reps: numero(`reps_${p}`),
    rir: numero(`rir_${p}`),
  }));
  for (const f of fuerza) {
    if (f.peso == null || f.reps == null || f.rir == null) {
      return { error: 'Completá peso, reps y RIR en los 6 ejercicios de fuerza.' };
    }
  }

  // --- Guardar: assessment + strength_tests ---
  const { data: assessment, error: errA } = await supabase
    .from('assessments')
    .insert({
      client_id: user.id,
      mediciones,
      test_resistencia: testResistencia,
      estado: 'pendiente',
    })
    .select('id')
    .single();
  if (errA || !assessment) return { error: errA?.message ?? 'No se pudo guardar el testeo.' };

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

  revalidatePath('/cliente', 'layout');
  redirect('/cliente');
}
