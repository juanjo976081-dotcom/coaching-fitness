import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSesion } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { fijarCargasIniciales } from './actions';

interface DayEx {
  id: string;
  carga_actual: number | null;
  rep_min: number;
  rep_max: number;
  rir_objetivo: number;
  exercises: { nombre: string } | null;
}
interface DiaFuerza {
  tipo: string;
  day_exercises: DayEx[];
}

export default async function TestInicialPage() {
  const { user, perfil } = await getSesion();
  if (!user) redirect('/login');
  if (perfil?.rol === 'coach') redirect('/coach');

  const supabase = await createClient();

  const { data: planRaw } = await supabase
    .from('plans')
    .select(
      'id, workout_days(tipo, day_exercises(id, carga_actual, rep_min, rep_max, rir_objetivo, exercises(nombre)))',
    )
    .eq('client_id', user.id)
    .eq('estado', 'activo')
    .limit(1)
    .maybeSingle();
  const plan = planRaw as { id: string; workout_days: DiaFuerza[] } | null;
  if (!plan) redirect('/cliente');

  // Ejercicios de fuerza con carga vacía, agrupados por nombre (un input por ejercicio).
  const porNombre = new Map<string, { ids: string[]; rep_min: number; rep_max: number; rir: number }>();
  for (const wd of plan.workout_days ?? []) {
    if (wd.tipo !== 'fuerza') continue;
    for (const de of wd.day_exercises ?? []) {
      if (de.carga_actual != null) continue; // ya tiene carga: no se toca
      const nombre = de.exercises?.nombre ?? 'Ejercicio';
      const prev = porNombre.get(nombre);
      if (prev) prev.ids.push(de.id);
      else
        porNombre.set(nombre, {
          ids: [de.id],
          rep_min: de.rep_min,
          rep_max: de.rep_max,
          rir: de.rir_objetivo,
        });
    }
  }
  const ejercicios = [...porNombre.entries()].map(([nombre, v]) => ({ nombre, ...v }));

  return (
    <main className="mx-auto max-w-md px-4 py-8">
      <Link href="/cliente" className="text-sm text-white">
        ← Mi plan
      </Link>
      <h1 className="mt-1 text-2xl font-bold text-neutral-100">Tu test de arranque 📋</h1>
      <p className="mt-2 text-sm text-neutral-300">
        Estos son los movimientos principales de tu plan. Hacé cada uno buscando un peso con el que
        completes el rango dejando <b>2-3 repeticiones en reserva (RIR)</b>, y anotá acá ese peso. Será tu
        punto de partida; tu plan se personaliza desde ahí.
      </p>
      <p className="mt-2 text-xs text-neutral-500">
        No sabés aún un ejercicio? Dejalo en blanco y lo cargás cuando lo hagas en tu entreno.
      </p>

      {ejercicios.length === 0 ? (
        <p className="mt-8 text-sm text-neutral-400">
          ¡Ya tenés tus cargas cargadas! No hay nada pendiente por acá.
        </p>
      ) : (
        <form action={fijarCargasIniciales} className="mt-6 space-y-3">
          <input type="hidden" name="n" value={ejercicios.length} />
          {ejercicios.map((e, i) => (
            <div key={e.nombre} className="rounded-xl border border-neutral-800 bg-neutral-900 p-3">
              <input type="hidden" name={`ids_${i}`} value={e.ids.join(',')} />
              <p className="font-medium text-neutral-100">{e.nombre}</p>
              <p className="text-xs text-neutral-400">
                Objetivo: {e.rep_min}-{e.rep_max} reps · RIR {e.rir}
              </p>
              <div className="mt-2">
                <label className="text-xs text-neutral-400" htmlFor={`peso_${i}`}>
                  Peso que usás (kg)
                </label>
                <input
                  id={`peso_${i}`}
                  name={`peso_${i}`}
                  type="number"
                  step="0.5"
                  min="0"
                  inputMode="decimal"
                  placeholder="kg"
                  className="mt-1 w-full rounded-lg border border-neutral-700 px-3 py-2 text-base outline-none focus:border-white"
                />
              </div>
            </div>
          ))}
          <button
            type="submit"
            className="w-full rounded-lg bg-marca-acento py-3 font-semibold text-black"
          >
            Guardar mis cargas
          </button>
        </form>
      )}
    </main>
  );
}
