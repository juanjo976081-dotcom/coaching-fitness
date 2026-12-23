import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSesion } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';

interface SetRow {
  peso: number | null;
  logged_session_id: string;
  day_exercises: { exercises: { nombre: string } | null } | null;
}

export default async function ProgresoPage() {
  const { user, perfil } = await getSesion();
  if (!user) redirect('/login');
  if (perfil?.rol === 'coach') redirect('/coach');

  const supabase = await createClient();

  // Sesiones registradas (fecha).
  const { data: sesRaw } = await supabase
    .from('logged_sessions')
    .select('id, fecha, workout_days(nombre)')
    .eq('client_id', user.id)
    .order('fecha', { ascending: true });
  const sesiones = (sesRaw ?? []) as unknown as {
    id: string;
    fecha: string;
    workout_days: { nombre: string } | null;
  }[];
  const fechaPorSesion = new Map(sesiones.map((s) => [s.id, s.fecha]));

  // Series registradas (para progresión de cargas).
  let sets: SetRow[] = [];
  if (sesiones.length) {
    const { data: setRaw } = await supabase
      .from('logged_sets')
      .select('peso, logged_session_id, day_exercises(exercises(nombre))')
      .in(
        'logged_session_id',
        sesiones.map((s) => s.id),
      );
    sets = (setRaw ?? []) as unknown as SetRow[];
  }

  // Progresión por ejercicio: primer peso vs. último peso (máximo por fecha).
  const porEjercicio = new Map<string, { fecha: string; peso: number }[]>();
  for (const s of sets) {
    const nombre = s.day_exercises?.exercises?.nombre;
    const fecha = fechaPorSesion.get(s.logged_session_id);
    if (!nombre || !fecha || s.peso == null) continue;
    const arr = porEjercicio.get(nombre) ?? [];
    arr.push({ fecha, peso: s.peso });
    porEjercicio.set(nombre, arr);
  }

  const progresion = [...porEjercicio.entries()]
    .map(([nombre, regs]) => {
      regs.sort((a, b) => a.fecha.localeCompare(b.fecha));
      const inicial = regs[0]!.peso;
      const actual = regs[regs.length - 1]!.peso;
      return { nombre, inicial, actual, delta: Math.round((actual - inicial) * 100) / 100 };
    })
    .sort((a, b) => b.delta - a.delta);

  return (
    <main className="mx-auto max-w-md px-4 py-8">
      <Link href="/cliente" className="text-sm text-white">
        ← Mi plan
      </Link>
      <h1 className="mt-1 text-2xl font-bold text-neutral-100">Mi progreso 📈</h1>

      <div className="mt-4 grid grid-cols-2 gap-3">
        <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-4 text-center">
          <p className="text-3xl font-bold text-white">{sesiones.length}</p>
          <p className="text-xs text-neutral-400">entrenamientos registrados</p>
        </div>
        <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-4 text-center">
          <p className="text-3xl font-bold text-white">{progresion.length}</p>
          <p className="text-xs text-neutral-400">ejercicios con registro</p>
        </div>
      </div>

      {progresion.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-neutral-700 bg-neutral-900 p-6 text-center text-sm text-neutral-400">
          Todavía no registraste series. Cuando completes tus entrenos, vas a ver acá cómo suben tus cargas. 💪
        </div>
      ) : (
        <section className="mt-6">
          <h2 className="mb-2 font-semibold text-neutral-100">Cómo vienen tus cargas</h2>
          <div className="space-y-2">
            {progresion.map((p) => (
              <div
                key={p.nombre}
                className="flex items-center justify-between rounded-lg border border-neutral-800 bg-neutral-900 p-3 text-sm"
              >
                <span className="text-neutral-200">{p.nombre}</span>
                <span className="text-neutral-400">
                  {p.inicial} → <b className="text-neutral-100">{p.actual} kg</b>{' '}
                  {p.delta > 0 ? (
                    <span className="text-green-600">▲ +{p.delta}</span>
                  ) : p.delta < 0 ? (
                    <span className="text-amber-600">▼ {p.delta}</span>
                  ) : (
                    <span className="text-neutral-500">=</span>
                  )}
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
