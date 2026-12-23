'use server';

import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { createClient } from '@/lib/supabase/server';

export interface EstadoForm {
  error?: string;
}

export async function guardarOnboarding(
  _prev: EstadoForm | null,
  formData: FormData,
): Promise<EstadoForm> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const sexo = String(formData.get('sexo') ?? '');
  const fechaNacimiento = String(formData.get('fecha_nacimiento') ?? '');
  const objetivo = String(formData.get('objetivo') ?? '');
  const dias = Number(formData.get('dias_disponibles') ?? 0);
  const equipamiento = String(formData.get('equipamiento') ?? '');
  const lesiones = String(formData.get('lesiones') ?? '').trim();
  const carreraDistancia = String(formData.get('carrera_distancia') ?? '').trim();
  const carreraFecha = String(formData.get('carrera_fecha') ?? '').trim();
  const aceptoImagen = formData.get('acepto_imagen') === 'on';

  if (!sexo || !fechaNacimiento || !objetivo || !dias || !equipamiento) {
    return { error: 'Completá todos los campos obligatorios.' };
  }
  if (!aceptoImagen) {
    return { error: 'Tenés que aceptar los términos y el uso de imagen para continuar.' };
  }
  if (objetivo === 'Correr una carrera' && !carreraFecha) {
    return { error: 'Poné la fecha de tu carrera.' };
  }

  // Asignar al coach por defecto (función segura; un cliente no ve perfiles ajenos).
  const { data: coachId } = await supabase.rpc('coach_por_defecto');

  const { error } = await supabase.from('client_details').upsert({
    id: user.id,
    coach_id: (coachId as string | null) ?? null,
    sexo,
    fecha_nacimiento: fechaNacimiento,
    objetivo,
    dias_disponibles: dias,
    equipamiento,
    lesiones: lesiones.length > 0 ? lesiones : null,
    carrera_distancia: objetivo === 'Correr una carrera' && carreraDistancia ? carreraDistancia : null,
    carrera_fecha: objetivo === 'Correr una carrera' && carreraFecha ? carreraFecha : null,
    acepto_imagen: true,
    fecha_acepto: new Date().toISOString().slice(0, 10),
  });
  if (error) return { error: error.message };

  revalidatePath('/cliente', 'layout');
  redirect('/cliente/bienvenida');
}
