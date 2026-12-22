'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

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
