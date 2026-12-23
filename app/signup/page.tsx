'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { signup, reenviarConfirmacion, type EstadoForm } from '../login/actions';

export default function SignupPage() {
  const [state, action, pending] = useActionState<EstadoForm | null, FormData>(signup, null);
  const [reState, reAction, rePending] = useActionState<EstadoForm | null, FormData>(
    reenviarConfirmacion,
    null,
  );

  // Pantalla "revisá tu correo" tras un registro exitoso.
  if (state?.emailEnviado) {
    return (
      <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4 py-10">
        <p className="text-lg font-extrabold tracking-tight text-neutral-100">
          PRJCT180<span className="text-neutral-100">.</span>
        </p>
        <div className="mt-6 rounded-xl border border-neutral-800 bg-neutral-900 p-5 text-center">
          <p className="text-4xl">📬</p>
          <h1 className="mt-3 text-xl font-bold text-neutral-100">Revisá tu correo</h1>
          <p className="mt-2 text-sm text-neutral-300">
            Te mandamos un enlace de confirmación a{' '}
            <b className="text-neutral-100">{state.emailEnviado}</b>. Tocalo para activar tu cuenta y
            entrar.
          </p>
          <p className="mt-2 text-xs text-neutral-500">
            ¿No lo ves? Revisá la carpeta de <b>spam</b> o <b>promociones</b>. Puede tardar un par de
            minutos.
          </p>

          <Link
            href="/login"
            className="mt-5 block w-full rounded-lg bg-marca-acento py-2.5 font-semibold text-black"
          >
            Ya lo confirmé → Entrar
          </Link>

          <form action={reAction} className="mt-3">
            <input type="hidden" name="email" value={state.emailEnviado} />
            <button
              type="submit"
              disabled={rePending}
              className="w-full rounded-lg border border-neutral-700 py-2 text-sm text-neutral-300 disabled:opacity-60"
            >
              {rePending ? 'Reenviando…' : 'Reenviar correo'}
            </button>
          </form>
          {reState?.ok && <p className="mt-2 text-sm text-green-400">{reState.ok}</p>}
          {reState?.error && <p className="mt-2 text-sm text-red-400">{reState.error}</p>}
        </div>
      </main>
    );
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center px-4 py-10">
      <p className="text-lg font-extrabold tracking-tight text-neutral-100">PRJCT180<span className="text-neutral-100">.</span></p>
      <h1 className="mt-4 text-2xl font-bold text-neutral-100">Creá tu cuenta</h1>
      <p className="mt-1 text-sm text-neutral-500">
        Bienvenido/a 👋 En unos minutos armamos tu plan a tu medida.
      </p>

      <form action={action} className="mt-6 space-y-4">
        <div>
          <label className="block text-sm font-medium text-neutral-200" htmlFor="nombre">
            Nombre
          </label>
          <input
            id="nombre"
            name="nombre"
            type="text"
            required
            autoComplete="name"
            className="mt-1 w-full rounded-lg border border-neutral-700 px-3 py-2 text-base outline-none focus:border-white"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-neutral-200" htmlFor="email">
            Correo
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            autoComplete="email"
            className="mt-1 w-full rounded-lg border border-neutral-700 px-3 py-2 text-base outline-none focus:border-white"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-neutral-200" htmlFor="password">
            Contraseña
          </label>
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={6}
            autoComplete="new-password"
            className="mt-1 w-full rounded-lg border border-neutral-700 px-3 py-2 text-base outline-none focus:border-white"
          />
        </div>

        {state?.error && <p className="text-sm text-red-400">{state.error}</p>}
        {state?.ok && <p className="text-sm text-green-400">{state.ok}</p>}

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-lg bg-marca-acento py-2.5 font-semibold text-black disabled:opacity-60"
        >
          {pending ? 'Creando…' : 'Crear cuenta'}
        </button>
      </form>

      <p className="mt-6 text-center text-sm text-neutral-400">
        ¿Ya tenés cuenta?{' '}
        <Link href="/login" className="font-semibold text-white">
          Entrar
        </Link>
      </p>
    </main>
  );
}
