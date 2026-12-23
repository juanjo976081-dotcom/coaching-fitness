'use client';

import { useActionState } from 'react';
import { guardarMedida, type EstadoMedida } from './actions';

const input =
  'mt-1 w-full rounded-lg border border-neutral-700 px-3 py-2 text-base outline-none focus:border-white';
const label = 'block text-xs text-neutral-400';

const CAMPOS: { name: string; label: string; unidad: string }[] = [
  { name: 'peso', label: 'Peso', unidad: 'kg' },
  { name: 'cintura', label: 'Cintura', unidad: 'cm' },
  { name: 'cadera', label: 'Cadera', unidad: 'cm' },
  { name: 'pecho', label: 'Pecho', unidad: 'cm' },
  { name: 'brazo', label: 'Brazo', unidad: 'cm' },
  { name: 'muslo', label: 'Muslo', unidad: 'cm' },
  { name: 'grasa_pct', label: '% grasa', unidad: '%' },
];

export default function MedidasForm() {
  const [state, action, pending] = useActionState<EstadoMedida | null, FormData>(guardarMedida, null);

  return (
    <form action={action} className="mt-4 rounded-xl border border-neutral-800 bg-neutral-900 p-4">
      <p className="text-sm font-medium text-neutral-100">Cargá tus medidas de hoy</p>
      <p className="mt-0.5 text-xs text-neutral-500">
        Completá lo que tengas. Lo ideal es medirte en ayunas y una vez al mes.
      </p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {CAMPOS.map((c) => (
          <div key={c.name}>
            <label className={label} htmlFor={c.name}>
              {c.label} ({c.unidad})
            </label>
            <input
              id={c.name}
              name={c.name}
              type="number"
              step="0.1"
              inputMode="decimal"
              className={input}
            />
          </div>
        ))}
      </div>
      {state?.error && <p className="mt-2 text-sm text-red-400">{state.error}</p>}
      <button
        type="submit"
        disabled={pending}
        className="mt-4 w-full rounded-lg bg-marca-acento py-2.5 font-semibold text-black disabled:opacity-60"
      >
        {pending ? 'Guardando…' : 'Guardar medidas'}
      </button>
    </form>
  );
}
