'use server';

import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

// Guarda (o borra) el link del video de un ejercicio. La RLS garantiza que
// solo un coach pueda modificar la librería.
export async function guardarVideo(formData: FormData): Promise<void> {
  const id = String(formData.get('id') ?? '');
  const url = String(formData.get('url') ?? '').trim();
  if (!id) return;

  const supabase = await createClient();
  await supabase
    .from('exercises')
    .update({ video_url: url.length > 0 ? url : null })
    .eq('id', id);

  revalidatePath('/coach/libreria');
}
