import Link from 'next/link';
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

export default async function TesteoPage({
  searchParams,
}: {
  searchParams: Promise<{ modo?: string }>;
}) {
  const { modo } = await searchParams;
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

  const objetivo = (detalle.objetivo as string | null) ?? '';
  const esRunning = objetivo === 'Correr una carrera' || objetivo === 'Mejorar mi running';
  const esGymPuro = objetivo === 'Ganar músculo';

  // --- Pantalla de introducción (sin modo elegido) ---
  if (modo !== 'completo' && modo !== 'principiante') {
    return (
      <main className="mx-auto max-w-md px-4 py-8">
        <h1 className="text-2xl font-bold text-neutral-100">Armemos tu plan 💪</h1>
        <p className="mt-2 text-sm text-neutral-300">
          Tu plan se personaliza con tu nivel y tus cargas. Primero necesitamos unos datos tuyos.
          Elegí cómo querés arrancar:
        </p>

        <div className="mt-6 space-y-4">
          <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-4">
            <h2 className="font-semibold text-neutral-100">Ya entreno y sé mis cargas</h2>
            <p className="mt-1 text-sm text-neutral-400">
              {esRunning
                ? 'Hacé el test de Cooper y cargá tus medidas. Tu plan sale afinado desde el día 1.'
                : 'Hacé el test completo (fuerza + medidas) y tu plan sale afinado desde el día 1.'}
            </p>
            <Link
              href="/cliente/testeo?modo=completo"
              className="mt-3 inline-block rounded-lg bg-marca-acento px-4 py-2 text-sm font-semibold text-black"
            >
              Hacer el test completo →
            </Link>
          </div>

          <div className="rounded-xl border border-white/30 bg-neutral-900 p-4">
            <h2 className="font-semibold text-neutral-100">Estoy empezando / no sé mis cargas</h2>
            <p className="mt-1 text-sm text-neutral-400">
              Te armamos tu rutina <b className="text-neutral-200">ya mismo</b>. En tu primera semana
              aprendés los movimientos (que son justo los del test) y vas cargando tus números: tu plan se
              personaliza solo a medida que entrenás.
            </p>
            <p className="mt-2 text-xs text-neutral-500">
              Solo te pedimos tus medidas{esRunning ? ' y el test de Cooper' : ''} para arrancar.
            </p>
            <Link
              href="/cliente/testeo?modo=principiante"
              className="mt-3 inline-block rounded-lg border border-white px-4 py-2 text-sm font-medium text-white"
            >
              Empezar sin pesos y aprender →
            </Link>
          </div>
        </div>
      </main>
    );
  }

  const esPrincipiante = modo === 'principiante';
  // En modo completo el test de fuerza depende del objetivo; en principiante nunca se pide.
  const mostrarFuerza = !esPrincipiante && !esRunning;
  const mostrarCooper = !esGymPuro; // gym puro no hace Cooper (en ambos modos)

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
      <Link href="/cliente/testeo" className="text-sm text-white">
        ← Volver
      </Link>
      <h1 className="mt-1 text-2xl font-bold text-neutral-100">
        {esPrincipiante ? 'Tus datos para arrancar' : 'Tu testeo inicial'}
      </h1>
      <p className="mt-2 text-sm text-neutral-300">
        {esPrincipiante
          ? 'Con esto te armamos tu rutina. Los pesos los vas a ir cargando vos en tu primera semana, haciendo los ejercicios.'
          : 'Esto define tu nivel y tus cargas de arranque. Hacelo con calma y buena técnica. Tu coach lo revisa después.'}
      </p>
      <TesteoForm
        ejercicios={ejercicios}
        mostrarFuerza={mostrarFuerza}
        mostrarCooper={mostrarCooper}
        modo={esPrincipiante ? 'principiante' : 'completo'}
      />
    </main>
  );
}
