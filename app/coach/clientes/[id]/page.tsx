import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSesion } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import {
  guardarRevision,
  generarPlan,
  activarPlan,
  aprobarPropuesta,
  rechazarPropuesta,
  avanzarSemana,
} from './actions';

interface Propuesta {
  id: string;
  tipo: string;
  carga_actual: number | null;
  carga_propuesta: number | null;
  rep_objetivo_nuevo: number | null;
  razon: string | null;
  frenos: string[] | null;
  day_exercises: { id: string; exercises: { nombre: string } | null } | null;
}

const TIPO_LABEL: Record<string, string> = {
  subir: '⬆️ Subir carga',
  bajar: '⬇️ Bajar carga',
  mantener: '➡️ Mantener',
  sumar_rep: '➕ Sumar rep',
};

interface DiaPlan {
  id: string;
  nombre: string;
  orden: number;
  tipo: string;
  running: { titulo?: string; zona?: string; duracionMin?: number } | null;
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
      {ordenados.map((d) =>
        d.tipo === 'running' ? (
          <div key={d.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3">
            <p className="font-medium text-slate-900">🏃 {d.running?.titulo ?? d.nombre}</p>
            <p className="text-sm text-slate-600">
              {d.running?.zona ?? ''} · ~{d.running?.duracionMin ?? '—'} min
            </p>
          </div>
        ) : (
          <div key={d.id} className="rounded-lg border border-slate-200 p-3">
            <p className="font-medium text-slate-900">💪 {d.nombre}</p>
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

export default async function ClienteDetalle({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ avance?: string }>;
}) {
  const { id } = await params;
  const { avance } = await searchParams;
  const AVANCE_MSG: Record<string, string> = {
    ok: '✅ Semana siguiente generada (borrador). Revisá y activá el plan.',
    mantener: '⏸️ Adherencia baja esta semana: el plan NO avanzó. Se mantiene la semana actual.',
    finalizado: '🏁 El plan llegó a su última semana (carrera).',
    sinplan: 'No hay un plan activo para avanzar.',
    error: 'No se pudo generar la semana siguiente.',
  };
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
      'id, estado, semana, split, workout_days(id, nombre, orden, tipo, running, day_exercises(orden, series_objetivo, rep_min, rep_max, rir_objetivo, carga_actual, bloque, agrupacion, descanso_seg, metodo, exercises(nombre)))',
    )
    .eq('client_id', id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  const plan = planRaw as
    | { id: string; estado: string; semana: number; split: string | null; workout_days: DiaPlan[] }
    | null;

  // Propuestas de progresión pendientes.
  const { data: propRaw } = await supabase
    .from('progression_proposals')
    .select(
      'id, tipo, carga_actual, carga_propuesta, rep_objetivo_nuevo, razon, frenos, created_at, day_exercises(id, exercises(nombre))',
    )
    .eq('client_id', id)
    .eq('estado', 'pendiente')
    .order('created_at', { ascending: false });
  const propuestas = (propRaw ?? []) as unknown as Propuesta[];

  // Adherencia: días entrenados en los últimos 7.
  const hace7 = new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10);
  const { data: asisRows } = await supabase
    .from('asistencias')
    .select('fecha')
    .eq('client_id', id)
    .eq('asistio', true)
    .gte('fecha', hace7);
  const asistenciaSemana = (asisRows ?? []).length;

  // Fotos de progreso más recientes (URLs firmadas, bucket privado).
  const { data: fotoRow } = await supabase
    .from('fotos_progreso')
    .select('mes, frente_path, lado_path, espalda_path')
    .eq('client_id', id)
    .order('mes', { ascending: false })
    .limit(1)
    .maybeSingle();
  const fotos: { label: string; url: string }[] = [];
  let fotosMes: string | null = null;
  if (fotoRow) {
    fotosMes = fotoRow.mes as string;
    const items: [string, string | null][] = [
      ['Frente', fotoRow.frente_path as string | null],
      ['Lado', fotoRow.lado_path as string | null],
      ['Espalda', fotoRow.espalda_path as string | null],
    ];
    for (const [label, path] of items) {
      if (!path) continue;
      const { data: signed } = await supabase.storage.from('progreso').createSignedUrl(path, 3600);
      if (signed?.signedUrl) fotos.push({ label, url: signed.signedUrl });
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <Link href="/coach/clientes" className="text-sm text-marca-acento">
        ← Clientes
      </Link>
      <h1 className="mt-1 text-2xl font-bold text-slate-900">{nombre}</h1>
      <p className="text-sm text-slate-500">
        {detalle.objetivo} · {detalle.dias_disponibles} días/sem · {detalle.equipamiento}
      </p>

      {avance && AVANCE_MSG[avance] && (
        <div className="mt-4 rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
          {AVANCE_MSG[avance]}
        </div>
      )}

      {/* Datos del cuestionario */}
      <section className="mt-6 rounded-xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
        <h2 className="mb-2 font-semibold text-slate-900">Perfil</h2>
        <div className="grid grid-cols-2 gap-1">
          <span>Sexo: {detalle.sexo ?? '—'}</span>
          <span>Edad: {edad ?? '—'}</span>
          <span>Fase: {detalle.fase}</span>
          <span>Nivel: {detalle.nivel ?? 'sin asignar'}</span>
          <span>Asistencia (7d): {asistenciaSemana} día(s)</span>
        </div>
        {detalle.lesiones && <p className="mt-2">⚠️ Lesiones: {detalle.lesiones}</p>}
      </section>

      {fotos.length > 0 && (
        <section className="mt-6 rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="mb-2 font-semibold text-slate-900">
            Fotos de progreso{fotosMes ? ` · ${fotosMes}` : ''}
          </h2>
          <div className="grid grid-cols-3 gap-2">
            {fotos.map((f) => (
              <a key={f.label} href={f.url} target="_blank" rel="noreferrer" className="block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.url} alt={f.label} className="aspect-[3/4] w-full rounded-lg object-cover" />
                <p className="mt-1 text-center text-xs text-slate-500">{f.label}</p>
              </a>
            ))}
          </div>
        </section>
      )}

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

      {propuestas.length > 0 && (
        <section className="mt-6 rounded-xl border border-amber-300 bg-amber-50 p-4">
          <h2 className="font-semibold text-slate-900">
            Propuestas de progresión ({propuestas.length})
          </h2>
          <p className="text-sm text-slate-600">Revisá y aprobá o ajustá la carga de cada una.</p>
          <div className="mt-3 space-y-3">
            {propuestas.map((p) => (
              <div key={p.id} className="rounded-lg border border-slate-200 bg-white p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-slate-900">
                    {p.day_exercises?.exercises?.nombre ?? 'Ejercicio'}
                  </span>
                  <span className="text-sm">{TIPO_LABEL[p.tipo] ?? p.tipo}</span>
                </div>
                <p className="mt-1 text-sm text-slate-600">
                  {p.carga_actual ?? '—'} kg → <b>{p.carga_propuesta ?? '—'} kg</b>
                  {p.rep_objetivo_nuevo ? ` · meta ${p.rep_objetivo_nuevo} reps` : ''}
                </p>
                {p.razon && <p className="mt-1 text-xs text-slate-500">{p.razon}</p>}
                {p.frenos && p.frenos.length > 0 && (
                  <p className="text-xs text-amber-700">Frenos: {p.frenos.join(', ')}</p>
                )}
                <div className="mt-2 flex flex-wrap items-end gap-2">
                  <form action={aprobarPropuesta} className="flex items-end gap-2">
                    <input type="hidden" name="client_id" value={id} />
                    <input type="hidden" name="proposal_id" value={p.id} />
                    <input type="hidden" name="day_exercise_id" value={p.day_exercises?.id ?? ''} />
                    <div>
                      <label className="block text-xs text-slate-500">Carga final (kg)</label>
                      <input
                        name="carga_final"
                        type="number"
                        step="0.5"
                        defaultValue={p.carga_propuesta ?? ''}
                        className="w-24 rounded-lg border border-slate-300 px-2 py-1 text-sm outline-none focus:border-marca-acento"
                      />
                    </div>
                    <button className="rounded-lg bg-green-600 px-3 py-1.5 text-sm font-semibold text-white">
                      Aprobar
                    </button>
                  </form>
                  <form action={rechazarPropuesta}>
                    <input type="hidden" name="client_id" value={id} />
                    <input type="hidden" name="proposal_id" value={p.id} />
                    <button className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-600">
                      Rechazar
                    </button>
                  </form>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {detalle.nivel && (
        <section className="mt-6 rounded-xl border border-slate-200 bg-white p-4">
          <h2 className="font-semibold text-slate-900">Plan de entrenamiento</h2>
          {plan?.split && <p className="text-sm text-slate-500">{plan.split}</p>}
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
                {plan.estado === 'activo' && (
                  <form action={avanzarSemana}>
                    <input type="hidden" name="client_id" value={id} />
                    <button className="rounded-lg border border-marca-acento px-4 py-2 text-sm font-medium text-marca-acento">
                      Avanzar semana →
                    </button>
                  </form>
                )}
              </div>
            </>
          )}
        </section>
      )}
    </main>
  );
}
