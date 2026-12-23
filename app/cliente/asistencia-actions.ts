'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

function hoyISO(): string {
  return new Date().toISOString().slice(0, 10);
}

// El cliente marca si entrenó hoy o no (un registro por día).
export async function registrarAsistencia(formData: FormData): Promise<void> {
  const asistio = String(formData.get('asistio') ?? '') === 'si';
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return;

  await supabase
    .from('asistencias')
    .upsert({ client_id: user.id, fecha: hoyISO(), asistio }, { onConflict: 'client_id,fecha' });

  revalidatePath('/cliente', 'layout');
}
