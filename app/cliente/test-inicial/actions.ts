'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

// Fija las cargas de arranque que el cliente conoce. Solo aplica sobre ejercicios
// con carga vacía (la función fijar_carga_inicial no pisa el progreso aprobado).
export async function fijarCargasIniciales(formData: FormData): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const n = Number(formData.get('n') ?? 0);
  for (let i = 0; i < n; i++) {
    const pesoRaw = String(formData.get(`peso_${i}`) ?? '').trim();
    if (pesoRaw === '') continue;
    const peso = Number(pesoRaw);
    if (Number.isNaN(peso) || peso <= 0) continue;
    const ids = String(formData.get(`ids_${i}`) ?? '')
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    for (const id of ids) {
      await supabase.rpc('fijar_carga_inicial', { p_day_exercise_id: id, p_peso: peso });
    }
  }

  revalidatePath('/cliente', 'layout');
  redirect('/cliente?cargas=ok');
}
