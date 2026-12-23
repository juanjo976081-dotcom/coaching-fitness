'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { signup, type EstadoForm } from '../login/actions';

export default function SignupPage() {
  const [state, action, pending] = useActionState<EstadoForm | null, FormData>(signup, null);

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4 py-10">
      <p className="text-lg font-extrabold tracking-tight text-slate-900">PRJCT180<span className="text-slate-900">.</span></p>
      <h1 className="mt-4 text-2xl font-bold text-slate-900">Creá tu cuenta</h1>
      <p className="mt-1 text-sm text-slate-400">
        Bienvenido/a 👋 En unos minutos armamos tu plan a tu medida.
      </p>

      <form action={action} className="mt-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-slate-700" htmlFor="nombre">
            Nombre
          </label>
          <input
            id="nombre"
            name="nombre"
            type="text"
            required
            autoComplete="name"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base outline-none focus:border-marca-acento"
          />
        </div>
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
            minLength={6}
            autoComplete="new-password"
            className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-base outline-none focus:border-marca-acento"
          />
        </div>

        {state?.error && <p className="text-sm text-red-600">{state.error}</p>}
        {state?.ok && <p className="text-sm text-green-700">{state.ok}</p>}

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-lg bg-marca-acento py-2.5 font-semibold text-white disabled:opacity-60"
        >
          {pending ? 'Creando…' : 'Crear cuenta'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-slate-500">
        ¿Ya tenés cuenta?{' '}
        <Link href="/login" className="font-semibold text-marca-acento">
          Entrar
        </Link>
      </p>
    </main>
  );
}
