'use client';

import { useActionState, useState } from 'react';
import { solicitarCambio, type EstadoDatos } from './actions';

const input =
  'mt-1 w-full rounded-lg border border-neutral-700 px-3 py-2 text-base outline-none focus:border-white';
const label = 'block text-sm font-medium text-neutral-200';

export interface DatosActuales {
  objetivo: string;
  dias_disponibles: number | null;
  equipamiento: string;
  lesiones: string;
  carrera_distancia: string;
  carrera_fecha: string;
}

export default function DatosForm({ actuales }: { actuales: DatosActuales }) {
  const [state, action, pending] = useActionState<EstadoDatos | null, FormData>(solicitarCambio, null);
  const [objetivo, setObjetivo] = useState(actuales.objetivo);

  return (
    <form action={action} className="mt-4 space-y-4">
      <div>
        <label className={label} htmlFor="objetivo">
          Objetivo principal
        </label>
        <select
          id="objetivo"
          name="objetivo"
          required
          className={input}
          value={objetivo}
          onChange={(e) => setObjetivo(e.target.value)}
        >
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
              <select
                id="carrera_distancia"
                name="carrera_distancia"
                className={input}
                defaultValue={actuales.carrera_distancia || '10K'}
              >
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
              <input
                id="carrera_fecha"
                name="carrera_fecha"
                type="date"
                className={input}
                defaultValue={actuales.carrera_fecha}
              />
            </div>
          </div>
        </div>
      )}

      <div>
        <label className={label} htmlFor="dias_disponibles">
          Días por semana que podés entrenar
        </label>
        <select
          id="dias_disponibles"
          name="dias_disponibles"
          required
          className={input}
          defaultValue={actuales.dias_disponibles ? String(actuales.dias_disponibles) : ''}
        >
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
        <select
          id="equipamiento"
          name="equipamiento"
          required
          className={input}
          defaultValue={actuales.equipamiento}
        >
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
          defaultValue={actuales.lesiones}
          placeholder="Ej. molestia en el hombro derecho, rodilla operada…"
          className={input}
        />
      </div>

      <div>
        <label className={label} htmlFor="motivo">
          ¿Por qué querés el cambio? <span className="text-neutral-500">(opcional)</span>
        </label>
        <textarea
          id="motivo"
          name="motivo"
          rows={2}
          placeholder="Ej. cambié de gimnasio, ahora puedo entrenar 1 día más…"
          className={input}
        />
      </div>

      {state?.error && <p className="text-sm text-red-400">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-marca-acento py-2.5 font-semibold text-black disabled:opacity-60"
      >
        {pending ? 'Enviando…' : 'Enviar solicitud a mi coach'}
      </button>
      <p className="text-center text-xs text-neutral-500">
        Tu coach revisa el cambio antes de que afecte tu plan.
      </p>
    </form>
  );
}
