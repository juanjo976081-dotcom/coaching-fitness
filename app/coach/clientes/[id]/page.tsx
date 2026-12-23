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
  aprobarCambioPerfil,
  rechazarCambioPerfil,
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

interface CambioPerfil {
  id: string;
  objetivo: string | null;
  dias_disponibles: number | null;
  equipamiento: string | null;
  lesiones: string | null;
  carrera_distancia: string | null;
  carrera_fecha: string | null;
  motivo: string | null;
  created_at: string;
}

interface MedidaReciente {
  fecha: string;
  peso: number | null;
  grasa_pct: number | null;
  cintura: number | null;
  cadera: number | null;
  pecho: number | null;
  brazo: number | null;
  muslo: number | null;
}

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
          <div key={d.id} className="rounded-lg border border-neutral-800 bg-neutral-900 p-3">
            <p className="font-medium text-neutral-100">🏃 {d.running?.titulo ?? d.nombre}</p>
            <p className="text-sm text-neutral-300">
              {d.running?.zona ?? ''} · ~{d.running?.duracionMin ?? '—'} min
            </p>
          </div>
        ) : (
          <div key={d.id} className="rounded-lg border border-neutral-800 p-3">
            <p className="font-medium text-neutral-100">💪 {d.nombre}</p>
            <ul className="mt-1 space-y-0.5 text-sm text-neutral-300">
            {[...d.day_exercises]
              .sort((a, b) => a.orden - b.orden)
              .map((e, i) => (
                <li key={i}>
                  <span className="font-medium text-neutral-500">{e.bloque}</span>{' '}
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
  searchParams: Promise<{ avance?: string; cambio?: string }>;
}) {
  const { id } = await params;
  const { avance, cambio } = await searchParams;
  const AVANCE_MSG: Record<string, string> = {
    ok: '✅ Semana siguiente generada (borrador). Revisá y activá el plan.',
    mantener: '⏸️ Adherencia baja esta semana: el plan NO avanzó. Se mantiene la semana actual.',
    finalizado: '🏁 El plan llegó a su última semana (carrera).',
    sinplan: 'No hay un plan activo para avanzar.',
    error: 'No se pudo generar la semana siguiente.',
  };
  const CAMBIO_MSG: Record<string, string> = {
    aprobado: '✅ Cambio aplicado al perfil. Acordate de regenerar el plan para que tome los nuevos datos.',
    rechazado: 'Solicitud de cambio rechazada.',
  };
  const { user, perfil } = await getSesion();
  if (!user) redirect('/login');
  if (perfil?.rol !== 'coach') redirect('/cliente');

  const supabase = await createClient();

  const { data: detalle } = await supabase
    .from('client_details')
    .select(
      'id, sexo, fecha_nacimiento, objetivo, fase, nivel, dias_disponibles, equipamiento, lesiones, carrera_distancia, carrera_fecha',
    )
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

  // Solicitudes de cambio de perfil pendientes (el cliente pidió cambiar su plan).
  const { data: cambioRaw } = await supabase
    .from('cambios_perfil')
    .select(
      'id, objetivo, dias_disponibles, equipamiento, lesiones, carrera_distancia, carrera_fecha, motivo, created_at',
    )
    .eq('client_id', id)
    .eq('estado', 'pendiente')
    .order('created_at', { ascending: false });
  const cambios = (cambioRaw ?? []) as CambioPerfil[];

  // Medidas más recientes (el cliente las actualiza; el coach las ve).
  const { data: medRows } = await supabase
    .from('measurements')
    .select('fecha, peso, grasa_pct, cintura, cadera, pecho, brazo, muslo')
    .eq('client_id', id)
    .order('fecha', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(1);
  const medReciente = (medRows?.[0] ?? null) as MedidaReciente | null;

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
      <Link href="/coach/clientes" className="text-sm text-white">
        ← Clientes
      </Link>
      <h1 className="mt-1 text-2xl font-bold text-neutral-100">{nombre}</h1>
      <p className="text-sm text-neutral-400">
        {detalle.objetivo} · {detalle.dias_disponibles} días/sem · {detalle.equipamiento}
      </p>

      {avance && AVANCE_MSG[avance] && (
        <div className="mt-4 rounded-xl border border-neutral-800 bg-neutral-900 p-3 text-sm text-neutral-200">
          {AVANCE_MSG[avance]}
        </div>
      )}

      {cambio && CAMBIO_MSG[cambio] && (
        <div className="mt-4 rounded-xl border border-neutral-800 bg-neutral-900 p-3 text-sm text-neutral-200">
          {CAMBIO_MSG[cambio]}
        </div>
      )}

      {/* Solicitudes de cambio de perfil pendientes */}
      {cambios.length > 0 && (
        <section className="mt-6 rounded-xl border border-amber-500/40 bg-neutral-800 p-4">
          <h2 className="font-semibold text-amber-300">
            ✋ Solicitud{cambios.length > 1 ? 'es' : ''} de cambio ({cambios.length})
          </h2>
          <p className="text-sm text-neutral-300">
            El cliente pidió cambiar su plan. Aprobá para aplicar los datos; después regenerá el plan.
          </p>
          <div className="mt-3 space-y-3">
            {cambios.map((c) => {
              const filas: { label: string; actual: string; nuevo: string }[] = [
                {
                  label: 'Objetivo',
                  actual: (detalle.objetivo as string | null) ?? '—',
                  nuevo: c.objetivo ?? '—',
                },
                {
                  label: 'Días/sem',
                  actual: String(detalle.dias_disponibles ?? '—'),
                  nuevo: String(c.dias_disponibles ?? '—'),
                },
                {
                  label: 'Equipo',
                  actual: (detalle.equipamiento as string | null) ?? '—',
                  nuevo: c.equipamiento ?? '—',
                },
                {
                  label: 'Lesiones',
                  actual: (detalle.lesiones as string | null) ?? '—',
                  nuevo: c.lesiones ?? '—',
                },
              ];
              if (c.objetivo === 'Correr una carrera' || detalle.objetivo === 'Correr una carrera') {
                filas.push({
                  label: 'Carrera',
                  actual: `${(detalle.carrera_distancia as string | null) ?? '—'}${
                    detalle.carrera_fecha ? ` · ${detalle.carrera_fecha}` : ''
                  }`,
                  nuevo: `${c.carrera_distancia ?? '—'}${c.carrera_fecha ? ` · ${c.carrera_fecha}` : ''}`,
                });
              }
              return (
                <div key={c.id} className="rounded-lg border border-neutral-800 bg-neutral-900 p-3">
                  <ul className="space-y-1 text-sm">
                    {filas.map((f) => {
                      const cambió = f.actual !== f.nuevo;
                      return (
                        <li key={f.label} className={cambió ? 'text-neutral-100' : 'text-neutral-500'}>
                          <span className="text-xs uppercase text-neutral-500">{f.label}:</span>{' '}
                          {cambió ? (
                            <>
                              <span className="line-through text-neutral-500">{f.actual}</span> →{' '}
                              <b>{f.nuevo}</b>
                            </>
                          ) : (
                            f.actual
                          )}
                        </li>
                      );
                    })}
                  </ul>
                  {c.motivo && <p className="mt-2 text-xs text-neutral-400">💬 {c.motivo}</p>}
                  <div className="mt-3 flex gap-2">
                    <form action={aprobarCambioPerfil}>
                      <input type="hidden" name="client_id" value={id} />
                      <input type="hidden" name="cambio_id" value={c.id} />
                      <button className="rounded-lg bg-green-600 px-3 py-1.5 text-sm font-semibold text-black">
                        Aprobar cambio
                      </button>
                    </form>
                    <form action={rechazarCambioPerfil}>
                      <input type="hidden" name="client_id" value={id} />
                      <input type="hidden" name="cambio_id" value={c.id} />
                      <button className="rounded-lg border border-neutral-700 px-3 py-1.5 text-sm text-neutral-300">
                        Rechazar
                      </button>
                    </form>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Datos del cuestionario */}
      <section className="mt-6 rounded-xl border border-neutral-800 bg-neutral-900 p-4 text-sm text-neutral-300">
        <h2 className="mb-2 font-semibold text-neutral-100">Perfil</h2>
        <div className="grid grid-cols-2 gap-1">
          <span>Sexo: {detalle.sexo ?? '—'}</span>
          <span>Edad: {edad ?? '—'}</span>
          <span>Fase: {detalle.fase}</span>
          <span>Nivel: {detalle.nivel ?? 'sin asignar'}</span>
          <span>Asistencia (7d): {asistenciaSemana} día(s)</span>
        </div>
        {detalle.lesiones && <p className="mt-2">⚠️ Lesiones: {detalle.lesiones}</p>}
      </section>

      {medReciente && (
        <section className="mt-6 rounded-xl border border-neutral-800 bg-neutral-900 p-4 text-sm text-neutral-300">
          <h2 className="mb-2 font-semibold text-neutral-100">
            Medidas actuales <span className="text-xs font-normal text-neutral-500">· {medReciente.fecha}</span>
          </h2>
          <div className="grid grid-cols-3 gap-1">
            <span>Peso: {medReciente.peso ?? '—'} kg</span>
            <span>Cintura: {medReciente.cintura ?? '—'} cm</span>
            <span>Cadera: {medReciente.cadera ?? '—'} cm</span>
            <span>Pecho: {medReciente.pecho ?? '—'} cm</span>
            <span>Brazo: {medReciente.brazo ?? '—'} cm</span>
            <span>Muslo: {medReciente.muslo ?? '—'} cm</span>
            <span>% grasa: {medReciente.grasa_pct ?? '—'}</span>
          </div>
          <p className="mt-2 text-xs text-neutral-500">
            El cliente las actualiza desde la app. Son las más recientes que cargó.
          </p>
        </section>
      )}

      {fotos.length > 0 && (
        <section className="mt-6 rounded-xl border border-neutral-800 bg-neutral-900 p-4">
          <h2 className="mb-2 font-semibold text-neutral-100">
            Fotos de progreso{fotosMes ? ` · ${fotosMes}` : ''}
          </h2>
          <div className="grid grid-cols-3 gap-2">
            {fotos.map((f) => (
              <a key={f.label} href={f.url} target="_blank" rel="noreferrer" className="block">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={f.url} alt={f.label} className="aspect-[3/4] w-full rounded-lg object-cover" />
                <p className="mt-1 text-center text-xs text-neutral-400">{f.label}</p>
              </a>
            ))}
          </div>
        </section>
      )}

      {!assessment ? (
        <div className="mt-6 rounded-xl border border-dashed border-neutral-700 bg-neutral-900 p-6 text-center text-sm text-neutral-400">
          Este cliente todavía no hizo el testeo.
        </div>
      ) : (
        <>
          {/* Medidas */}
          <section className="mt-6 rounded-xl border border-neutral-800 bg-neutral-900 p-4 text-sm text-neutral-300">
            <h2 className="mb-2 font-semibold text-neutral-100">Medidas</h2>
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
          <section className="mt-6 rounded-xl border border-neutral-800 bg-neutral-900 p-4">
            <h2 className="mb-2 font-semibold text-neutral-100">Test de fuerza (cargas iniciales)</h2>
            <table className="w-full text-sm text-neutral-300">
              <thead>
                <tr className="text-left text-xs uppercase text-neutral-500">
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
          <section className="mt-6 rounded-xl border border-neutral-800 bg-neutral-900 p-4 text-sm text-neutral-300">
            <h2 className="mb-2 font-semibold text-neutral-100">Resistencia (Cooper 12 min)</h2>
            <div className="grid grid-cols-3 gap-1">
              <span>Distancia: {res.distancia_km ?? '—'} km</span>
              <span>Ritmo: {res.ritmo_txt ?? '—'} /km</span>
              <span>FC final: {res.fc_final ?? '—'} ppm</span>
            </div>
          </section>

          {/* Revisión */}
          <section className="mt-6 rounded-xl border border-white/40 bg-neutral-800 p-4">
            <h2 className="mb-2 font-semibold text-neutral-100">
              Revisión del coach {assessment.estado === 'revisado' && '✅'}
            </h2>
            <form action={guardarRevision} className="space-y-3">
              <input type="hidden" name="client_id" value={id} />
              <input type="hidden" name="assessment_id" value={assessment.id} />
              <div>
                <label className="block text-sm font-medium text-neutral-200" htmlFor="nivel">
                  Nivel asignado
                </label>
                <select
                  id="nivel"
                  name="nivel"
                  required
                  defaultValue={(assessment.nivel_resultado as string | null) ?? 'principiante'}
                  className="mt-1 w-full rounded-lg border border-neutral-700 px-3 py-2 text-base outline-none focus:border-white"
                >
                  <option value="principiante">Principiante</option>
                  <option value="intermedio">Intermedio</option>
                  <option value="avanzado">Avanzado</option>
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-neutral-200" htmlFor="notas">
                  Notas <span className="text-neutral-500">(opcional)</span>
                </label>
                <textarea
                  id="notas"
                  name="notas"
                  rows={2}
                  defaultValue={(assessment.notas_coach as string | null) ?? ''}
                  className="mt-1 w-full rounded-lg border border-neutral-700 px-3 py-2 text-base outline-none focus:border-white"
                />
              </div>
              <button className="w-full rounded-lg bg-marca-acento py-2.5 font-semibold text-black">
                {assessment.estado === 'revisado' ? 'Actualizar revisión' : 'Guardar y marcar revisado'}
              </button>
            </form>
          </section>
        </>
      )}

      {propuestas.length > 0 && (
        <section className="mt-6 rounded-xl border border-neutral-700 bg-neutral-800 p-4">
          <h2 className="font-semibold text-neutral-100">
            Propuestas de progresión ({propuestas.length})
          </h2>
          <p className="text-sm text-neutral-300">Revisá y aprobá o ajustá la carga de cada una.</p>
          <div className="mt-3 space-y-3">
            {propuestas.map((p) => (
              <div key={p.id} className="rounded-lg border border-neutral-800 bg-neutral-900 p-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-medium text-neutral-100">
                    {p.day_exercises?.exercises?.nombre ?? 'Ejercicio'}
                  </span>
                  <span className="text-sm">{TIPO_LABEL[p.tipo] ?? p.tipo}</span>
                </div>
                <p className="mt-1 text-sm text-neutral-300">
                  {p.carga_actual ?? '—'} kg → <b>{p.carga_propuesta ?? '—'} kg</b>
                  {p.rep_objetivo_nuevo ? ` · meta ${p.rep_objetivo_nuevo} reps` : ''}
                </p>
                {p.razon && <p className="mt-1 text-xs text-neutral-400">{p.razon}</p>}
                {p.frenos && p.frenos.length > 0 && (
                  <p className="text-xs text-amber-400">Frenos: {p.frenos.join(', ')}</p>
                )}
                <div className="mt-2 flex flex-wrap items-end gap-2">
                  <form action={aprobarPropuesta} className="flex items-end gap-2">
                    <input type="hidden" name="client_id" value={id} />
                    <input type="hidden" name="proposal_id" value={p.id} />
                    <input type="hidden" name="day_exercise_id" value={p.day_exercises?.id ?? ''} />
                    <div>
                      <label className="block text-xs text-neutral-400">Carga final (kg)</label>
                      <input
                        name="carga_final"
                        type="number"
                        step="0.5"
                        defaultValue={p.carga_propuesta ?? ''}
                        className="w-24 rounded-lg border border-neutral-700 px-2 py-1 text-sm outline-none focus:border-white"
                      />
                    </div>
                    <button className="rounded-lg bg-green-600 px-3 py-1.5 text-sm font-semibold text-black">
                      Aprobar
                    </button>
                  </form>
                  <form action={rechazarPropuesta}>
                    <input type="hidden" name="client_id" value={id} />
                    <input type="hidden" name="proposal_id" value={p.id} />
                    <button className="rounded-lg border border-neutral-700 px-3 py-1.5 text-sm text-neutral-300">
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
        <section className="mt-6 rounded-xl border border-neutral-800 bg-neutral-900 p-4">
          <h2 className="font-semibold text-neutral-100">Plan de entrenamiento</h2>
          {plan?.split && <p className="text-sm text-neutral-400">{plan.split}</p>}
          {!plan ? (
            <>
              <p className="mt-1 text-sm text-neutral-400">
                Generá el plan de gym a partir del nivel y las cargas del testeo.
              </p>
              <form action={generarPlan} className="mt-3">
                <input type="hidden" name="client_id" value={id} />
                <button className="rounded-lg bg-marca-acento px-4 py-2 text-sm font-semibold text-black">
                  Generar plan
                </button>
              </form>
            </>
          ) : (
            <>
              <p className="mt-1 text-sm text-neutral-300">
                Estado:{' '}
                {plan.estado === 'activo' ? (
                  <span className="font-medium text-green-400">activo ✅</span>
                ) : (
                  <span className="font-medium text-amber-400">borrador (revisá y activá)</span>
                )}
              </p>
              <PlanView dias={plan.workout_days ?? []} />
              <div className="mt-4 flex gap-2">
                {plan.estado !== 'activo' && (
                  <form action={activarPlan}>
                    <input type="hidden" name="client_id" value={id} />
                    <input type="hidden" name="plan_id" value={plan.id} />
                    <button className="rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-black">
                      Activar plan
                    </button>
                  </form>
                )}
                <form action={generarPlan}>
                  <input type="hidden" name="client_id" value={id} />
                  <button className="rounded-lg border border-neutral-700 px-4 py-2 text-sm text-neutral-300">
                    Regenerar
                  </button>
                </form>
                {plan.estado === 'activo' && (
                  <form action={avanzarSemana}>
                    <input type="hidden" name="client_id" value={id} />
                    <button className="rounded-lg border border-white px-4 py-2 text-sm font-medium text-white">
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
