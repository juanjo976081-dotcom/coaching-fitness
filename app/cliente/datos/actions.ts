'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

export interface EstadoDatos {
  error?: string;
}

export async function solicitarCambio(
  _prev: EstadoDatos | null,
  formData: FormData,
): Promise<EstadoDatos> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const objetivo = String(formData.get('objetivo') ?? '').trim();
  const diasRaw = String(formData.get('dias_disponibles') ?? '').trim();
  const equipamiento = String(formData.get('equipamiento') ?? '').trim();
  const lesiones = String(formData.get('lesiones') ?? '').trim();
  const carreraDistancia = String(formData.get('carrera_distancia') ?? '').trim();
  const carreraFecha = String(formData.get('carrera_fecha') ?? '').trim();
  const motivo = String(formData.get('motivo') ?? '').trim();

  const dias = diasRaw === '' ? null : Number(diasRaw);
  if (!objetivo || dias == null || Number.isNaN(dias) || !equipamiento) {
    return { error: 'Completá objetivo, días y equipo.' };
  }
  if (objetivo === 'Correr una carrera' && !carreraFecha) {
    return { error: 'Poné la fecha de tu carrera.' };
  }

  const esCarrera = objetivo === 'Correr una carrera';

  // Una solicitud pendiente a la vez: reemplazamos la anterior si existía.
  await supabase
    .from('cambios_perfil')
    .delete()
    .eq('client_id', user.id)
    .eq('estado', 'pendiente');

  const { error } = await supabase.from('cambios_perfil').insert({
    client_id: user.id,
    objetivo,
    dias_disponibles: dias,
    equipamiento,
    lesiones: lesiones.length > 0 ? lesiones : null,
    carrera_distancia: esCarrera && carreraDistancia ? carreraDistancia : null,
    carrera_fecha: esCarrera && carreraFecha ? carreraFecha : null,
    motivo: motivo.length > 0 ? motivo : null,
    estado: 'pendiente',
  });
  if (error) return { error: error.message };

  revalidatePath('/cliente/datos');
  redirect('/cliente/datos?enviado=1');
}

export async function cancelarSolicitud(): Promise<void> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  await supabase
    .from('cambios_perfil')
    .delete()
    .eq('client_id', user.id)
    .eq('estado', 'pendiente');

  revalidatePath('/cliente/datos');
  redirect('/cliente/datos');
}
