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
  searchParams: Promise<{ sesion?: string; arranque?: string; cargas?: string }>;
}) {
  const { sesion: sesionOk, arranque, cargas } = await searchParams;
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
    .select('id, split, workout_days(id, nombre, orden, tipo, day_exercises(carga_actual))')
    .eq('client_id', user.id)
    .eq('estado', 'activo')
    .limit(1)
    .maybeSingle();

  type DiaConCargas = {
    id: string;
    nombre: string;
    orden: number;
    tipo: string;
    day_exercises: { carga_actual: number | null }[];
  };
  const diasRaw = plan ? ((plan.workout_days ?? []) as DiaConCargas[]) : [];
  const dias = [...diasRaw].sort((a, b) => a.orden - b.orden);

  // ¿Faltan cargas de arranque? (principiante que todavía no cargó sus números)
  const faltanCargas = diasRaw.some(
    (d) => d.tipo === 'fuerza' && (d.day_exercises ?? []).some((e) => e.carga_actual == null),
  );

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

  // Motivación: afirmación del día (rota) + foto de referente.
  let afirmacionHoy: string | null = null;
  let referenteUrl: string | null = null;
  {
    const { data: afs } = await supabase
      .from('afirmaciones')
      .select('texto')
      .eq('client_id', user.id);
    const lista = (afs ?? []).map((a) => a.texto as string);
    if (lista.length > 0) {
      const inicioAno = Date.UTC(new Date().getUTCFullYear(), 0, 0);
      const diaDelAno = Math.floor((Date.now() - inicioAno) / 864e5);
      afirmacionHoy = lista[diaDelAno % lista.length] ?? null;
    }
    const { data: detRef } = await supabase
      .from('client_details')
      .select('referente_path')
      .eq('id', user.id)
      .maybeSingle();
    const path = (detRef?.referente_path as string | null) ?? null;
    if (path) {
      const { data: signed } = await supabase.storage.from('progreso').createSignedUrl(path, 3600);
      referenteUrl = signed?.signedUrl ?? null;
    }
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs font-extrabold tracking-tight text-neutral-100">
            PRJCT180<span className="text-neutral-100">.</span>
          </p>
          <p className="mt-2 text-sm text-neutral-400">Mi entrenamiento</p>
          <h1 className="text-2xl font-bold text-neutral-100">Hola, {perfil?.nombre ?? 'crack'} 💪</h1>
          <Link href="/cliente/bienvenida" className="text-xs text-neutral-500 underline">
            ¿Cómo funciona?
          </Link>
        </div>
        <form action={signOut}>
          <button className="rounded-lg border border-neutral-700 px-3 py-1.5 text-sm text-neutral-300">
            Salir
          </button>
        </form>
      </header>

      {/* Motivación del día: referente + afirmación */}
      <Link href="/cliente/motivacion" className="mt-6 block overflow-hidden rounded-xl border border-neutral-800 bg-neutral-900">
        {referenteUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={referenteUrl} alt="Tu referente" className="h-40 w-full object-cover opacity-90" />
        )}
        <div className="p-4">
          <p className="text-xs uppercase tracking-wide text-neutral-500">Afirmación del día</p>
          {afirmacionHoy ? (
            <p className="mt-1 text-lg font-semibold text-neutral-100">“{afirmacionHoy}”</p>
          ) : (
            <p className="mt-1 text-sm text-neutral-400">
              ✨ Configurá tu <b className="text-neutral-200">referente</b> y tus{' '}
              <b className="text-neutral-200">afirmaciones</b> para empezar a cambiar tu identidad.
            </p>
          )}
        </div>
      </Link>

      {sesionOk === 'ok' && (
        <div className="mt-6 rounded-xl border border-neutral-700 bg-neutral-800 p-4 text-sm text-green-400">
          ✅ ¡Sesión registrada! Tu coach va a revisar tu progreso y ajustar las cargas.
        </div>
      )}

      {arranque === '1' && (
        <div className="mt-6 rounded-xl border border-neutral-700 bg-neutral-800 p-4 text-sm text-neutral-200">
          🎉 ¡Tu rutina ya está lista! Esta primera semana es para <b>aprender los movimientos</b>. Hacé
          tu test de arranque y cargá los pesos que vayas usando.
        </div>
      )}

      {cargas === 'ok' && (
        <div className="mt-6 rounded-xl border border-neutral-700 bg-neutral-800 p-4 text-sm text-green-400">
          ✅ ¡Cargas guardadas! Tu plan ya está personalizado con tus números.
        </div>
      )}

      {plan && faltanCargas && (
        <Link
          href="/cliente/test-inicial"
          className="mt-6 flex items-center justify-between rounded-xl bg-marca-acento p-4 text-sm font-semibold text-black transition hover:opacity-90"
        >
          <span>📋 Hacé tu test de arranque (semana 1)</span>
          <span>→</span>
        </Link>
      )}

      {plan && (
        <Link
          href="/cliente/progreso"
          className="mt-4 flex items-center justify-between rounded-xl border border-neutral-800 bg-neutral-900 p-3 text-sm font-medium text-white transition hover:border-white"
        >
          <span>📈 Ver mi progreso</span>
          <span>→</span>
        </Link>
      )}

      {plan && (
        <Link
          href="/cliente/datos"
          className="mt-3 flex items-center justify-between rounded-xl border border-neutral-800 bg-neutral-900 p-3 text-sm font-medium text-white transition hover:border-white"
        >
          <span>⚙️ Mis datos y medidas</span>
          <span>→</span>
        </Link>
      )}

      {plan && (
        <Link
          href="/cliente/fotos"
          className={`mt-3 flex items-center justify-between rounded-xl p-3 text-sm font-medium transition ${
            fotosMes
              ? 'border border-neutral-800 bg-neutral-900 text-neutral-100 hover:border-white'
              : 'bg-marca-acento text-black hover:opacity-90'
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
          <h2 className="font-semibold text-neutral-100">Tu plan</h2>
          <p className="text-sm text-neutral-400">
            {plan.split ? `${plan.split} · ` : ''}Elegí el día que te toca entrenar.
          </p>

          {/* Racha + check diario de asistencia */}
          <div className="mt-4 rounded-xl border border-neutral-800 bg-neutral-900 p-4">
            <div className="mb-3 flex items-center gap-3 rounded-lg bg-neutral-800 p-3">
              <span className="text-3xl">🔥</span>
              <div>
                <p className="text-2xl font-bold leading-none text-neutral-100">{racha}</p>
                <p className="text-xs text-neutral-300">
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
                <p className="font-medium text-neutral-100">¿Entrenaste hoy?</p>
                <div className="mt-2 flex gap-2">
                  <form action={registrarAsistencia}>
                    <input type="hidden" name="asistio" value="si" />
                    <button className="rounded-lg bg-marca-acento px-4 py-2 text-sm font-semibold text-black">
                      Sí, entrené 💪
                    </button>
                  </form>
                  <form action={registrarAsistencia}>
                    <input type="hidden" name="asistio" value="no" />
                    <button className="rounded-lg border border-neutral-700 px-4 py-2 text-sm text-neutral-300">
                      Hoy no
                    </button>
                  </form>
                </div>
              </>
            ) : (
              <p className="text-sm text-neutral-200">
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
                className="rounded-xl border border-neutral-800 bg-neutral-900 p-4 transition hover:border-white"
              >
                <p className="text-xs text-neutral-500">
                  Día {i + 1} · {d.tipo === 'running' ? '🏃 Running' : '💪 Fuerza'}
                </p>
                <p className="text-lg font-semibold text-neutral-100">{d.nombre}</p>
              </Link>
            ))}
          </div>
        </section>
      ) : (
        <section className="mt-8 rounded-xl border border-neutral-800 bg-neutral-900 p-5">
          {assessment.estado === 'revisado' ? (
            <>
              <h2 className="font-semibold text-neutral-100">Tu coach está armando tu plan</h2>
              <p className="mt-2 text-sm text-neutral-300">
                Ya tenés nivel asignado. En cuanto tu plan esté activo, vas a ver tu entreno acá.
              </p>
            </>
          ) : (
            <>
              <h2 className="font-semibold text-neutral-100">✅ Testeo enviado</h2>
              <p className="mt-2 text-sm text-neutral-300">
                Tu coach está revisando tu testeo para definir tu nivel y tus cargas.
              </p>
            </>
          )}
        </section>
      )}
    </main>
  );
}
