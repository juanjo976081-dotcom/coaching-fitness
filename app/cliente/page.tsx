import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSesion } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { signOut } from '@/app/login/actions';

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

  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-sm text-slate-500">Mi entrenamiento</p>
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

      {plan ? (
        <section className="mt-8">
          <h2 className="font-semibold text-slate-900">Tu plan</h2>
          <p className="text-sm text-slate-500">
            {plan.split ? `${plan.split} · ` : ''}Elegí el día que te toca entrenar.
          </p>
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
