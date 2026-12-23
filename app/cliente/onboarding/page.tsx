'use client';

import { useActionState, useState } from 'react';
import { guardarOnboarding, type EstadoForm } from './actions';

const input =
  'mt-1 w-full rounded-lg border border-neutral-700 px-3 py-2 text-base outline-none focus:border-white';
const label = 'block text-sm font-medium text-neutral-200';

export default function OnboardingPage() {
  const [state, action, pending] = useActionState<EstadoForm | null, FormData>(
    guardarOnboarding,
    null,
  );
  const [objetivo, setObjetivo] = useState('');

  return (
    <main className="mx-auto max-w-md px-4 py-8">
      <h1 className="text-2xl font-bold text-neutral-100">Contanos de vos</h1>
      <p className="mt-1 text-sm text-neutral-400">
        Con esto armamos tu plan a tu medida. Toma 1 minuto.
      </p>

      <form action={action} className="mt-6 space-y-4">
        <div>
          <label className={label} htmlFor="sexo">
            Sexo
          </label>
          <select id="sexo" name="sexo" required className={input} defaultValue="">
            <option value="" disabled>
              Elegí…
            </option>
            <option value="hombre">Hombre</option>
            <option value="mujer">Mujer</option>
          </select>
        </div>

        <div>
          <label className={label} htmlFor="fecha_nacimiento">
            Fecha de nacimiento
          </label>
          <input id="fecha_nacimiento" name="fecha_nacimiento" type="date" required className={input} />
        </div>

        <div>
          <label className={label} htmlFor="objetivo">
            Tu objetivo principal
          </label>
          <select
            id="objetivo"
            name="objetivo"
            required
            className={input}
            value={objetivo}
            onChange={(e) => setObjetivo(e.target.value)}
          >
            <option value="" disabled>
              Elegí…
            </option>
            <option value="Bajar grasa">Bajar grasa</option>
            <option value="Recomposición corporal">Recomposición (bajar grasa y ganar músculo)</option>
            <option value="Ganar músculo">Ganar músculo</option>
            <option value="Mejorar mi running">Mejorar mi running</option>
            <option value="Correr una carrera">Correr una carrera (con fecha)</option>
          </select>
        </div>

        {objetivo === 'Correr una carrera' && (
          <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-3">
            <p className="text-sm font-medium text-neutral-200">Tu carrera</p>
            <div className="mt-2 grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs text-neutral-400" htmlFor="carrera_distancia">
                  Distancia
                </label>
                <select id="carrera_distancia" name="carrera_distancia" className={input} defaultValue="10K">
                  <option value="5K">5K</option>
                  <option value="10K">10K</option>
                  <option value="21K">21K (media)</option>
                  <option value="42K">42K (maratón)</option>
                </select>
              </div>
              <div>
                <label className="block text-xs text-neutral-400" htmlFor="carrera_fecha">
                  Fecha
                </label>
                <input id="carrera_fecha" name="carrera_fecha" type="date" className={input} />
              </div>
            </div>
          </div>
        )}

        <div>
          <label className={label} htmlFor="dias_disponibles">
            Días por semana que podés entrenar
          </label>
          <select id="dias_disponibles" name="dias_disponibles" required className={input} defaultValue="">
            <option value="" disabled>
              Elegí…
            </option>
            {[2, 3, 4, 5, 6].map((n) => (
              <option key={n} value={n}>
                {n} días
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className={label} htmlFor="equipamiento">
            ¿Con qué equipo contás?
          </label>
          <select id="equipamiento" name="equipamiento" required className={input} defaultValue="">
            <option value="" disabled>
              Elegí…
            </option>
            <option value="Gimnasio completo">Gimnasio completo</option>
            <option value="Gimnasio básico">Gimnasio básico</option>
            <option value="Casa con mancuernas">Casa con mancuernas</option>
            <option value="Peso corporal">Solo peso corporal</option>
          </select>
        </div>

        <div>
          <label className={label} htmlFor="lesiones">
            Lesiones o limitaciones <span className="text-neutral-500">(opcional)</span>
          </label>
          <textarea
            id="lesiones"
            name="lesiones"
            rows={3}
            placeholder="Ej. molestia en el hombro derecho, rodilla operada…"
            className={input}
          />
        </div>

        <label className="flex items-start gap-2 rounded-lg border border-neutral-800 bg-neutral-900 p-3 text-xs text-neutral-300">
          <input type="checkbox" name="acepto_imagen" className="mt-0.5" required />
          <span>
            Acepto los <b>Términos y Condiciones</b>. Autorizo a <b>PRJCT180</b> a usar mis fotos de
            progreso como contenido digital y testimonios para mostrar cambios físicos.
          </span>
        </label>

        {state?.error && <p className="text-sm text-red-400">{state.error}</p>}

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-lg bg-marca-acento py-2.5 font-semibold text-black disabled:opacity-60"
        >
          {pending ? 'Guardando…' : 'Continuar al testeo'}
        </button>
      </form>
    </main>
  );
}
