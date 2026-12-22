import { redirect } from 'next/navigation';
import { getSesion } from '@/lib/auth';
import { signOut } from '@/app/login/actions';

export default async function ClienteHome() {
  const { user, perfil } = await getSesion();
  if (!user) redirect('/login');
  if (perfil?.rol === 'coach') redirect('/coach');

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
        <h2 className="font-semibold text-slate-900">Todavía no tenés plan</h2>
        <p className="mt-2 text-sm text-slate-600">
          Cuando tu coach active tu plan, acá vas a ver tu entreno del día y vas a registrar tus series.
        </p>
      </section>
    </main>
  );
}
