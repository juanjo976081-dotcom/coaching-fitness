'use client';

import { useActionState } from 'react';
import { guardarTesteo, type EstadoForm } from './actions';

export interface EjercicioFuerza {
  patron: string;
  exerciseId: string;
  nombre: string;
  rango: string; // texto guía, ej. "8-10 reps a RIR 2"
}

const input =
  'mt-1 w-full rounded-lg border border-neutral-700 px-3 py-2 text-base outline-none focus:border-white';
const label = 'block text-sm font-medium text-neutral-200';

function Medida({ name, titulo, unidad, requerido }: { name: string; titulo: string; unidad: string; requerido?: boolean }) {
  return (
    <div>
      <label className={label} htmlFor={name}>
        {titulo} <span className="text-neutral-500">({unidad}){requerido ? ' *' : ''}</span>
      </label>
      <input id={name} name={name} type="number" step="0.1" min="0" required={requerido} className={input} />
    </div>
  );
}

export default function TesteoForm({
  ejercicios,
  mostrarFuerza,
  mostrarCooper,
  modo = 'completo',
}: {
  ejercicios: EjercicioFuerza[];
  mostrarFuerza: boolean;
  mostrarCooper: boolean;
  modo?: 'completo' | 'principiante';
}) {
  const [state, action, pending] = useActionState<EstadoForm | null, FormData>(guardarTesteo, null);

  return (
    <form action={action} className="mt-6 space-y-8">
      <input type="hidden" name="modo" value={modo} />
      {/* EXPLICACIÓN RIR (solo si hay test de fuerza) */}
      {mostrarFuerza && (
      <section className="rounded-xl border border-neutral-800 bg-neutral-900 p-4">
        <h2 className="font-semibold text-neutral-100">Antes de empezar: ¿qué es el RIR?</h2>
        <p className="mt-1 text-sm text-neutral-200">
          RIR = <b>Repeticiones En Reserva</b>: cuántas repeticiones <b>más</b> podrías hacer, con buena
          técnica, antes de no poder más. Si terminás una serie y sentís que te quedaban 2 en el tanque,
          eso es <b>RIR 2</b>.
        </p>
        <ul className="mt-2 space-y-0.5 text-sm text-neutral-300">
          <li><b>RIR 3</b> — lejos del fallo (todavía fácil)</li>
          <li><b>RIR 2</b> — exigente pero controlado 👈 <b>lo que buscamos en el testeo</b></li>
          <li><b>RIR 1</b> — muy cerca del fallo</li>
          <li><b>RIR 0</b> — al fallo total, no podés hacer ni una más</li>
        </ul>
      </section>
      )}

      {/* MEDIDAS */}
      <section>
        <h2 className="text-lg font-semibold text-neutral-100">Medidas corporales</h2>
        <p className="text-sm text-neutral-400">El peso y la estatura son obligatorios; el resto, opcional.</p>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <Medida name="peso" titulo="Peso" unidad="kg" requerido />
          <Medida name="estatura" titulo="Estatura" unidad="cm" requerido />
          <Medida name="cintura" titulo="Cintura" unidad="cm" />
          <Medida name="cadera" titulo="Cadera" unidad="cm" />
          <Medida name="pecho" titulo="Pecho" unidad="cm" />
          <Medida name="brazo" titulo="Brazo" unidad="cm" />
          <Medida name="muslo" titulo="Muslo" unidad="cm" />
        </div>
      </section>

      {/* FUERZA */}
      {mostrarFuerza && (
      <section>
        <h2 className="text-lg font-semibold text-neutral-100">Test de fuerza por RIR</h2>
        <p className="text-sm text-neutral-400">
          En cada ejercicio, buscá un peso con el que completes el rango objetivo quedando a <b>RIR 2</b>.
          Anotá el peso, las reps que lograste y el RIR que sentiste.
        </p>
        <div className="mt-3 space-y-4">
          {ejercicios.map((e) => (
            <div key={e.patron} className="rounded-xl border border-neutral-800 bg-neutral-900 p-3">
              <p className="font-medium text-neutral-100">{e.nombre}</p>
              <p className="text-xs text-neutral-400">Objetivo: {e.rango}</p>
              <input type="hidden" name={`ex_${e.patron}`} value={e.exerciseId} />
              <div className="mt-2 grid grid-cols-3 gap-2">
                <div>
                  <label className="text-xs text-neutral-400" htmlFor={`peso_${e.patron}`}>
                    Peso (kg)
                  </label>
                  <input id={`peso_${e.patron}`} name={`peso_${e.patron}`} type="number" step="0.5" min="0" required className={input} />
                </div>
                <div>
                  <label className="text-xs text-neutral-400" htmlFor={`reps_${e.patron}`}>
                    Reps
                  </label>
                  <input id={`reps_${e.patron}`} name={`reps_${e.patron}`} type="number" min="0" required className={input} />
                </div>
                <div>
                  <label className="text-xs text-neutral-400" htmlFor={`rir_${e.patron}`}>
                    RIR
                  </label>
                  <input id={`rir_${e.patron}`} name={`rir_${e.patron}`} type="number" min="0" max="5" required className={input} />
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>
      )}

      {/* COOPER */}
      {mostrarCooper && (
      <section>
        <h2 className="text-lg font-semibold text-neutral-100">Test de Cooper (12 min)</h2>
        <p className="text-sm text-neutral-400">
          Corré 12 minutos a tu máximo sostenible y anotá cuántos kilómetros recorriste. Con eso calculamos
          tu ritmo y tus zonas de entrenamiento.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-3">
          <div>
            <label className={label} htmlFor="cooper_distancia">
              Distancia en 12 min <span className="text-neutral-500">(km) *</span>
            </label>
            <input id="cooper_distancia" name="cooper_distancia" type="number" step="0.01" min="0" required className={input} />
          </div>
          <div>
            <label className={label} htmlFor="cooper_fc">
              FC final <span className="text-neutral-500">(ppm, opcional)</span>
            </label>
            <input id="cooper_fc" name="cooper_fc" type="number" min="0" className={input} />
          </div>
        </div>
        <p className="mt-1 text-xs text-neutral-500">
          La frecuencia cardíaca es opcional: entrenamos por ritmo y sensaciones. Anotala solo si notaste un
          valor raro (muy alto o muy bajo).
        </p>
      </section>
      )}

      {state?.error && <p className="text-sm text-red-400">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-marca-acento py-3 font-semibold text-black disabled:opacity-60"
      >
        {pending
          ? 'Enviando…'
          : modo === 'principiante'
            ? 'Crear mi rutina y empezar →'
            : 'Enviar testeo'}
      </button>
    </form>
  );
}
