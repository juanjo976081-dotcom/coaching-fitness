import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSesion } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { signOut } from '@/app/login/actions';
import { registrarAsistencia } from './asistencia-actions';
import { calcularRacha } from '@/engine/racha';

export default async function ClienteHome({
  searchParams,
}: {
  searchParams: Promise<{ sesion?: string }>;
}) {
  const { sesion: sesionOk } = await searchParams;
  const { user, perfil } = await getSesion();
  if (!user) redirect('/login');
  if (perfil?.rol === 'coach') redirect('/coach');

  const supabase = await createClient();

  const { data: detalle } = await supabase
    .from('client_details')
    .select('id')
    .eq('id', user.id)
    .maybeSingle();
  if (!detalle) redirect('/cliente/onboarding');

  const { data: assessment } = await supabase
    .from('assessments')
    .select('id, estado')
    .eq('client_id', user.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!assessment) redirect('/cliente/testeo');

  // ¿Hay plan activo?
  const { data: plan } = await supabase
    .from('plans')
    .select('id, split, workout_days(id, nombre, orden, tipo)')
    .eq('client_id', user.id)
    .eq('estado', 'activo')
    .limit(1)
    .maybeSingle();

  const dias = plan
    ? [
        ...((plan.workout_days ?? []) as { id: string; nombre: string; orden: number; tipo: string }[]),
      ].sort((a, b) => a.orden - b.orden)
    : [];

  // Check diario de asistencia (solo con plan activo).
  const hoyISO = new Date().toISOString().slice(0, 10);
  const hace7 = new Date(Date.now() - 6 * 864e5).toISOString().slice(0, 10);
  let asisHoy: boolean | null = null;
  let entrenadosSemana = 0;
  let racha = 0;
  if (plan) {
    const hace60 = new Date(Date.now() - 60 * 864e5).toISOString().slice(0, 10);
    const { data: regs } = await supabase
      .from('asistencias')
      .select('fecha, asistio')
      .eq('client_id', user.id)
      .gte('fecha', hace60);
    const registros = (regs ?? []) as { fecha: string; asistio: boolean }[];
    asisHoy = registros.find((r) => r.fecha === hoyISO)?.asistio ?? null;
    entrenadosSemana = registros.filter((r) => r.asistio && r.fecha >= hace7).length;
    racha = calcularRacha(registros);
  }

  // ¿Ya subió las fotos de este mes?
  let fotosMes = false;
  if (plan) {
    const mesActual = new Date().toISOString().slice(0, 7);
    const { data: f } = await supabase
      .from('fotos_progreso')
      .select('id')
      .eq('client_id', user.id)
      .eq('mes', mesActual)
      .maybeSingle();
    fotosMes = !!f;
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs font-extrabold tracking-tight text-slate-900">
            PRJCT180<span className="text-slate-900">.</span>
          </p>
          <p className="mt-2 text-sm text-slate-500">Mi entrenamiento</p>
          <h1 className="text-2xl font-bold text-slate-900">Hola, {perfil?.nombre ?? 'crack'} 💪</h1>
        </div>
        <form action={signOut}>
          <button className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-600">
            Salir
          </button>
        </form>
      </header>

      {sesionOk === 'ok' && (
        <div className="mt-6 rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">
          ✅ ¡Sesión registrada! Tu coach va a revisar tu progreso y ajustar las cargas.
        </div>
      )}

      {plan && (
        <Link
          href="/cliente/progreso"
          className="mt-4 flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3 text-sm font-medium text-marca-acento transition hover:border-marca-acento"
        >
          <span>📈 Ver mi progreso</span>
          <span>→</span>
        </Link>
      )}

      {plan && (
        <Link
          href="/cliente/fotos"
          className={`mt-3 flex items-center justify-between rounded-xl p-3 text-sm font-medium transition ${
            fotosMes
              ? 'border border-slate-200 bg-white text-slate-900 hover:border-slate-900'
              : 'bg-marca-acento text-white hover:opacity-90'
          }`}
        >
          <span>
            {fotosMes ? '📸 Fotos del mes subidas ✅' : '📸 Es momento de tus fotos del mes'}
          </span>
          <span>→</span>
        </Link>
      )}

      {plan ? (
        <section className="mt-8">
          <h2 className="font-semibold text-slate-900">Tu plan</h2>
          <p className="text-sm text-slate-500">
            {plan.split ? `${plan.split} · ` : ''}Elegí el día que te toca entrenar.
          </p>

          {/* Racha + check diario de asistencia */}
          <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4">
            <div className="mb-3 flex items-center gap-3 rounded-lg bg-slate-100 p-3">
              <span className="text-3xl">🔥</span>
              <div>
                <p className="text-2xl font-bold leading-none text-slate-900">{racha}</p>
                <p className="text-xs text-slate-600">
                  {racha === 0
                    ? '¡Empezá tu racha hoy!'
                    : racha === 1
                      ? 'día de racha · ¡seguí así!'
                      : 'días de racha · ¡no la cortes!'}
                </p>
              </div>
            </div>
            {asisHoy === null ? (
              <>
                <p className="font-medium text-slate-900">¿Entrenaste hoy?</p>
                <div className="mt-2 flex gap-2">
                  <form action={registrarAsistencia}>
                    <input type="hidden" name="asistio" value="si" />
                    <button className="rounded-lg bg-marca-acento px-4 py-2 text-sm font-semibold text-white">
                      Sí, entrené 💪
                    </button>
                  </form>
                  <form action={registrarAsistencia}>
                    <input type="hidden" name="asistio" value="no" />
                    <button className="rounded-lg border border-slate-300 px-4 py-2 text-sm text-slate-600">
                      Hoy no
                    </button>
                  </form>
                </div>
              </>
            ) : (
              <p className="text-sm text-slate-700">
                {asisHoy ? 'Hoy: entrenaste ✅' : 'Hoy: día sin entrenar 😴'} · Esta semana:{' '}
                <b>{entrenadosSemana}</b> día(s) entrenado(s).
              </p>
            )}
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {dias.map((d, i) => (
              <Link
                key={d.id}
                href={`/cliente/dia/${d.id}`}
                className="rounded-xl border border-slate-200 bg-white p-4 transition hover:border-marca-acento"
              >
                <p className="text-xs text-slate-400">
                  Día {i + 1} · {d.tipo === 'running' ? '🏃 Running' : '💪 Fuerza'}
                </p>
                <p className="text-lg font-semibold text-slate-900">{d.nombre}</p>
              </Link>
            ))}
          </div>
        </section>
      ) : (
        <section className="mt-8 rounded-xl border border-slate-200 bg-white p-5">
          {assessment.estado === 'revisado' ? (
            <>
              <h2 className="font-semibold text-slate-900">Tu coach está armando tu plan</h2>
              <p className="mt-2 text-sm text-slate-600">
                Ya tenés nivel asignado. En cuanto tu plan esté activo, vas a ver tu entreno acá.
              </p>
            </>
          ) : (
            <>
              <h2 className="font-semibold text-slate-900">✅ Testeo enviado</h2>
              <p className="mt-2 text-sm text-slate-600">
                Tu coach está revisando tu testeo para definir tu nivel y tus cargas.
              </p>
            </>
          )}
        </section>
      )}
    </main>
  );
}
