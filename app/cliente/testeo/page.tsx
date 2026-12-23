import { redirect } from 'next/navigation';
import { getSesion } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import TesteoForm, { type EjercicioFuerza } from './TesteoForm';

// Patrón -> ejercicio de referencia + rango objetivo del testeo (RIR 2).
const REFERENCIAS: { patron: string; nombre: string; rango: string }[] = [
  { patron: 'rodilla_dominante', nombre: 'Sentadilla con barra', rango: '8-10 reps a RIR 2' },
  { patron: 'bisagra_cadera', nombre: 'Peso muerto rumano', rango: '8-10 reps a RIR 2' },
  { patron: 'empuje_horizontal', nombre: 'Press de banca', rango: '8-10 reps a RIR 2' },
  { patron: 'empuje_vertical', nombre: 'Press militar de pie', rango: '8-10 reps a RIR 2' },
  { patron: 'traccion_vertical', nombre: 'Jalón al pecho', rango: '8-12 reps a RIR 2' },
  { patron: 'traccion_horizontal', nombre: 'Remo con barra', rango: '10-12 reps a RIR 2' },
];

export default async function TesteoPage() {
  const { user, perfil } = await getSesion();
  if (!user) redirect('/login');
  if (perfil?.rol === 'coach') redirect('/coach');

  const supabase = await createClient();

  const { data: detalle } = await supabase
    .from('client_details')
    .select('id, objetivo')
    .eq('id', user.id)
    .maybeSingle();
  if (!detalle) redirect('/cliente/onboarding');

  // Si ya hizo el testeo, no lo repite.
  const { data: yaTiene } = await supabase
    .from('assessments')
    .select('id')
    .eq('client_id', user.id)
    .limit(1)
    .maybeSingle();
  if (yaTiene) redirect('/cliente');

  // El testeo se adapta al objetivo: running no pide cargas de gym; gym puro no pide Cooper.
  const objetivo = (detalle.objetivo as string | null) ?? '';
  const esRunning = objetivo === 'Correr una carrera' || objetivo === 'Mejorar mi running';
  const esGymPuro = objetivo === 'Ganar músculo';
  const mostrarFuerza = !esRunning; // running no hace test de fuerza de gym
  const mostrarCooper = !esGymPuro; // gym puro no hace Cooper

  // Buscar los 6 ejercicios de referencia (solo si hay test de fuerza).
  let ejercicios: EjercicioFuerza[] = [];
  if (mostrarFuerza) {
    const nombres = REFERENCIAS.map((r) => r.nombre);
    const { data: ejs } = await supabase
      .from('exercises')
      .select('id, nombre')
      .is('coach_id', null)
      .in('nombre', nombres);
    const porNombre = new Map((ejs ?? []).map((e) => [e.nombre as string, e.id as string]));
    ejercicios = REFERENCIAS.flatMap((r) => {
      const id = porNombre.get(r.nombre);
      return id ? [{ patron: r.patron, exerciseId: id, nombre: r.nombre, rango: r.rango }] : [];
    });
  }

  return (
    <main className="mx-auto max-w-md px-4 py-8">
      <h1 className="text-2xl font-bold text-neutral-100">Tu testeo inicial</h1>
      <p className="mt-2 text-sm text-neutral-300">
        Esto define tu nivel y tus cargas de arranque. Hacelo con calma y buena técnica. Tu coach lo revisa
        después.
      </p>
      <TesteoForm ejercicios={ejercicios} mostrarFuerza={mostrarFuerza} mostrarCooper={mostrarCooper} />
    </main>
  );
}
