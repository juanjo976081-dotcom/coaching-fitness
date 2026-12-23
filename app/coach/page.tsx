import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSesion } from '@/lib/auth';
import { signOut } from '@/app/login/actions';

export default async function CoachHome() {
  const { user, perfil } = await getSesion();
  if (!user) redirect('/login');
  if (perfil?.rol !== 'coach') redirect('/cliente');

  return (
    <main className="mx-auto max-w-2xl px-4 py-10">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs font-extrabold tracking-tight text-neutral-100">
            PRJCT180<span className="text-neutral-100">.</span>
          </p>
          <p className="mt-2 text-sm text-neutral-400">Panel del coach</p>
          <h1 className="text-2xl font-bold text-neutral-100">Hola, {perfil.nombre ?? 'coach'} 👋</h1>
        </div>
        <form action={signOut}>
          <button className="rounded-lg border border-neutral-700 px-3 py-1.5 text-sm text-neutral-300">
            Salir
          </button>
        </form>
      </header>

      <nav className="mt-8 grid gap-3 sm:grid-cols-2">
        <Link
          href="/coach/libreria"
          className="rounded-xl border border-neutral-800 bg-neutral-900 p-5 transition hover:border-white"
        >
          <h2 className="font-semibold text-neutral-100">💪 Librería de ejercicios</h2>
          <p className="mt-1 text-sm text-neutral-400">Ver y revisar los ejercicios base.</p>
        </Link>
        <Link
          href="/coach/clientes"
          className="rounded-xl border border-neutral-800 bg-neutral-900 p-5 transition hover:border-white"
        >
          <h2 className="font-semibold text-neutral-100">👥 Clientes</h2>
          <p className="mt-1 text-sm text-neutral-400">Ver testeos y asignar nivel.</p>
        </Link>
      </nav>
    </main>
  );
}
