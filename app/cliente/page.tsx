import { redirect } from 'next/navigation';
import { getSesion } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { signOut } from '@/app/login/actions';

export default async function ClienteHome() {
  const { user, perfil } = await getSesion();
  if (!user) redirect('/login');
  if (perfil?.rol === 'coach') redirect('/coach');

  const supabase = await createClient();

  // ¿Completó el cuestionario?
  const { data: detalle } = await supabase
    .from('client_details')
    .select('id, objetivo')
    .eq('id', user.id)
    .maybeSingle();
  if (!detalle) redirect('/cliente/onboarding');

  // ¿Hizo el testeo?
  const { data: assessment } = await supabase
    .from('assessments')
    .select('id, estado')
    .eq('client_id', user.id)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (!assessment) redirect('/cliente/testeo');

  const enRevision = assessment.estado !== 'revisado';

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

      <section className="mt-8 rounded-xl border border-slate-200 bg-white p-5">
        {enRevision ? (
          <>
            <h2 className="font-semibold text-slate-900">✅ Testeo enviado</h2>
            <p className="mt-2 text-sm text-slate-600">
              Tu coach está revisando tu testeo para definir tu nivel y tus cargas. Apenas active tu plan,
              lo vas a ver acá.
            </p>
          </>
        ) : (
          <>
            <h2 className="font-semibold text-slate-900">Tu coach está armando tu plan</h2>
            <p className="mt-2 text-sm text-slate-600">
              Ya tenés nivel asignado. En cuanto tu plan esté activo, vas a ver tu entreno del día acá.
            </p>
          </>
        )}
      </section>
    </main>
  );
}
