'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { login, type EstadoForm } from './actions';

export default function LoginPage() {
  const [state, action, pending] = useActionState<EstadoForm | null, FormData>(login, null);

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4 py-10">
      <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">PRJCT180<span className="text-slate-900">.</span></h1>
      <p className="mt-1 text-sm text-slate-400">Entrená con tu coach, a tu medida.</p>

      <form action={action} className="mt-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700" htmlFor="email">
            Correo
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base outline-none focus:border-marca-acento"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-slate-700" htmlFor="password">
            Contraseña
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            autoComplete="current-password"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base outline-none focus:border-marca-acento"
          />
        </div>

        {state?.error && <p className="text-sm text-red-600">{state.error}</p>}

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-lg bg-marca-acento py-2.5 font-semibold text-white disabled:opacity-60"
        >
          {pending ? 'Entrando…' : 'Entrar'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        ¿No tenés cuenta?{' '}
        <Link href="/signup" className="font-semibold text-marca-acento">
          Crear cuenta
        </Link>
      </p>
    </main>
  );
}
