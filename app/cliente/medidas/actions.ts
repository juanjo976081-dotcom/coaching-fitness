'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

export interface EstadoMedida {
  error?: string;
}

export async function guardarMedida(
  _prev: EstadoMedida | null,
  formData: FormData,
): Promise<EstadoMedida> {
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

  const fila = {
    client_id: user.id,
    peso: numero('peso'),
    grasa_pct: numero('grasa_pct'),
    cintura: numero('cintura'),
    cadera: numero('cadera'),
    pecho: numero('pecho'),
    brazo: numero('brazo'),
    muslo: numero('muslo'),
  };

  // Al menos un dato cargado.
  const algo = [fila.peso, fila.grasa_pct, fila.cintura, fila.cadera, fila.pecho, fila.brazo, fila.muslo].some(
    (v) => v != null,
  );
  if (!algo) return { error: 'Cargá al menos una medida.' };

  const { error } = await supabase.from('measurements').insert(fila);
  if (error) return { error: error.message };

  revalidatePath('/cliente/medidas');
  redirect('/cliente/medidas?ok=1');
}
