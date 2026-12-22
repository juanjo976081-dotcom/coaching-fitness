import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSesion } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { guardarRevision, generarPlan, activarPlan } from './actions';

interface DiaPlan {
  id: string;
  nombre: string;
  orden: number;
  day_exercises: {
    orden: number;
    series_objetivo: number;
    rep_min: number;
    rep_max: number;
    rir_objetivo: number;
    carga_actual: number | null;
    bloque: string | null;
    agrupacion: string | null;
    descanso_seg: number | null;
    metodo: string | null;
    exercises: { nombre: string } | null;
  }[];
}

function descansoTxt(seg: number | null): string {
  if (!seg) return '';
  if (seg >= 60) return `${Math.round(seg / 60)} min desc`;
  return `${seg}s desc`;
}

function PlanView({ dias }: { dias: DiaPlan[] }) {
  const ordenados = [...dias].sort((a, b) => a.orden - b.orden);
  return (
    <div className="mt-3 space-y-4">
      {ordenados.map((d) => (
        <div key={d.id} className="rounded-lg border border-slate-200 p-3">
          <p className="font-medium text-slate-900">{d.nombre}</p>
          <ul className="mt-1 space-y-0.5 text-sm text-slate-600">
            {[...d.day_exercises]
              .sort((a, b) => a.orden - b.orden)
              .map((e, i) => (
                <li key={i}>
                  <span className="font-medium text-slate-400">{e.bloque}</span>{' '}
                  {e.exercises?.nombre ?? '—'} — {e.series_objetivo}×{e.rep_min}-{e.rep_max} · RIR {e.rir_objetivo}
                  {e.carga_actual != null ? ` · ${e.carga_actual} kg` : ''}
                  {e.agrupacion === 'biserie' ? ' · bi-serie' : ''}
                  {e.descanso_seg ? ` · ${descansoTxt(e.descanso_seg)}` : ''}
                  {e.metodo ? ` · ${e.metodo}` : ''}
                </li>
              ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function edadDe(fecha: string | null): number | null {
  if (!fecha) return null;
  const n = new Date(fecha);
  if (Number.isNaN(n.getTime())) return null;
  const hoy = new Date();
  let e = hoy.getFullYear() - n.getFullYear();
  const m = hoy.getMonth() - n.getMonth();
  if (m < 0 || (m === 0 && hoy.getDate() < n.getDate())) e--;
  return e;
}

export default async function ClienteDetalle({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, perfil } = await getSesion();
  if (!user) redirect('/login');
  if (perfil?.rol !== 'coach') redirect('/cliente');

  const supabase = await createClient();

  const { data: detalle } = await supabase
    .from('client_details')
    .select('id, sexo, fecha_nacimiento, objetivo, fase, nivel, dias_disponibles, equipamiento, lesiones')
    .eq('id', id)
    .maybeSingle();
  if (!detalle) redirect('/coach/clientes');

  const { data: nombreRow } = await supabase.from('profiles').select('nombre').eq('id', id).maybeSingle();
  const nombre = nombreRow?.nombre ?? 'Cliente';

  const { data: assessment } = await supabase
    .from('assessments')
    .select('id, estado, mediciones, test_resistencia, nivel_resultado, notas_coach, created_at')
    .eq('client_id', id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  type Fila = { patron: string; peso: number | null; reps: number | null; rir: number | null; exercises: { nombre: string } | null };
  let fuerza: Fila[] = [];
  if (assessment) {
    const { data } = await supabase
      .from('strength_tests')
      .select('patron, peso, reps, rir, exercises(nombre)')
      .eq('assessment_id', assessment.id);
    fuerza = (data ?? []) as unknown as Fila[];
  }

  const med = (assessment?.mediciones ?? {}) as Record<string, number | null>;
  const res = (assessment?.test_resistencia ?? {}) as Record<string, number | string | null>;
  const edad = edadDe(detalle.fecha_nacimiento as string | null);

  // Plan más reciente (con días y ejercicios).
  const { data: planRaw } = await supabase
    .from('plans')
    .select(
      'id, estado, semana, workout_days(id, nombre, orden, day_exercises(orden, series_objetivo, rep_min, rep_max, rir_objetivo, carga_actual, bloque, agrupacion, descanso_seg, metodo, exercises(nombre)))',
    )
    .eq('client_id', id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  const plan = planRaw as
    | { id: string; estado: string; semana: number; workout_days: DiaPlan[] }
    | null;

  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <Link href="/coach/clientes" className="text-sm text-marca-acento">
        ← Clientes
      </Link>
      <h1 className="mt-1 text-2xl font-bold text-slate-900">{nombre}</h1>
      <p className="text-sm text-slate-500">
        {detalle.objetivo} · {detalle.dias_disponibles} días/sem · {detalle.equipamiento}
      </p>

      {/* Datos del cuestionario */}
      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
        <h2 className="mb-2 font-semibold text-slate-900">Perfil</h2>
        <div className="grid grid-cols-2 gap-1">
          <span>Sexo: {detalle.sexo ?? '—'}</span>
          <span>Edad: {edad ?? '—'}</span>
          <span>Fase: {detalle.fase}</span>
          <span>Nivel: {detalle.nivel ?? 'sin asignar'}</span>
        </div>
        {detalle.lesiones && <p className="mt-2">⚠️ Lesiones: {detalle.lesiones}</p>}
      </section>

      {!assessment ? (
        <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
          Este cliente todavía no hizo el testeo.
        </div>
      ) : (
        <>
          {/* Medidas */}
          <section className="mt-6 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
            <h2 className="mb-2 font-semibold text-slate-900">Medidas</h2>
            <div className="grid grid-cols-3 gap-1">
              <span>Peso: {med.peso ?? '—'} kg</span>
              <span>Estatura: {med.estatura ?? '—'} cm</span>
              <span>Cintura: {med.cintura ?? '—'} cm</span>
              <span>Cadera: {med.cadera ?? '—'} cm</span>
              <span>Pecho: {med.pecho ?? '—'} cm</span>
              <span>Brazo: {med.brazo ?? '—'} cm</span>
              <span>Muslo: {med.muslo ?? '—'} cm</span>
            </div>
          </section>

          {/* Fuerza */}
          <section className="mt-6 rounded-xl border border-slate-200 bg-white p-4">
            <h2 className="mb-2 font-semibold text-slate-900">Test de fuerza (cargas iniciales)</h2>
            <table className="w-full text-sm text-slate-600">
              <thead>
                <tr className="text-left text-xs uppercase text-slate-400">
                  <th className="py-1">Ejercicio</th>
                  <th className="py-1">Peso</th>
                  <th className="py-1">Reps</th>
                  <th className="py-1">RIR</th>
                </tr>
              </thead>
              <tbody>
                {fuerza.map((f, i) => (
                  <tr key={i} className="border-t border-slate-100">
                    <td className="py-1">{f.exercises?.nombre ?? f.patron}</td>
                    <td className="py-1">{f.peso ?? '—'} kg</td>
                    <td className="py-1">{f.reps ?? '—'}</td>
                    <td className="py-1">{f.rir ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>

          {/* Cooper */}
          <section className="mt-6 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
            <h2 className="mb-2 font-semibold text-slate-900">Resistencia (Cooper 12 min)</h2>
            <div className="grid grid-cols-3 gap-1">
              <span>Distancia: {res.distancia_km ?? '—'} km</span>
              <span>Ritmo: {res.ritmo_txt ?? '—'} /km</span>
              <span>FC final: {res.fc_final ?? '—'} ppm</span>
            </div>
          </section>

          {/* Revisión */}
          <section className="mt-6 rounded-xl border border-marca-acento/40 bg-blue-50 p-4">
            <h2 className="mb-2 font-semibold text-slate-900">
              Revisión del coach {assessment.estado === 'revisado' && '✅'}
            </h2>
            <form action={guardarRevision} className="space-y-3">
              <input type="hidden" name="client_id" value={id} />
              <input type="hidden" name="assessment_id" value={assessment.id} />
              <div>
                <label className="block text-sm font-medium text-slate-700" htmlFor="nivel">
                  Nivel asignado
                </label>
                <select
                  id="nivel"
                  name="nivel"
                  required
                  defaultValue={(assessment.nivel_resultado as string | null) ?? 'principiante'}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base outline-none focus:border-marca-acento"
                >
                  <option value="principiante">Principiante</option>
                  <option value="intermedio">Intermedio</option>
                  <option value="avanzado">Avanzado</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700" htmlFor="notas">
                  Notas <span className="text-slate-400">(opcional)</span>
                </label>
                <textarea
                  id="notas"
                  name="notas"
                  rows={2}
                  defaultValue={(assessment.notas_coach as string | null) ?? ''}
                  className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base outline-none focus:border-marca-acento"
                />
              </div>
              <button className="w-full rounded-lg bg-marca-acento py-2.5 font-semibold text-white">
                {assessment.estado === 'revisado' ? 'Actualizar revisión' : 'Guardar y marcar revisado'}
              </button>
            </form>
          </section>
        </>
      )}

      {detalle.nivel && (
        <section className="mt-6 rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="font-semibold text-slate-900">Plan de entrenamiento</h2>
          {!plan ? (
            <>
              <p className="mt-1 text-sm text-slate-500">
                Generá el plan de gym a partir del nivel y las cargas del testeo.
              </p>
              <form action={generarPlan} className="mt-3">
                <input type="hidden" name="client_id" value={id} />
                <button className="rounded-lg bg-marca-acento px-4 py-2 text-sm font-semibold text-white">
                  Generar plan
                </button>
              </form>
            </>
          ) : (
            <>
              <p className="mt-1 text-sm text-slate-600">
                Estado:{' '}
                {plan.estado === 'activo' ? (
                  <span className="font-medium text-green-700">activo ✅</span>
                ) : (
                  <span className="font-medium text-amber-700">borrador (revisá y activá)</span>
                )}
              </p>
              <PlanView dias={plan.workout_days ?? []} />
              <div className="mt-4 flex gap-2">
                {plan.estado !== 'activo' && (
                  <form action={activarPlan}>
                    <input type="hidden" name="client_id" value={id} />
                    <input type="hidden" name="plan_id" value={plan.id} />
                    <button className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white">
                      Activar plan
                    </button>
                  </form>
                )}
                <form action={generarPlan}>
                  <input type="hidden" name="client_id" value={id} />
                  <button className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-600">
                    Regenerar
                  </button>
                </form>
              </div>
            </>
          )}
        </section>
      )}
    </main>
  );
}
