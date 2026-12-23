'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { registrarSesion, type EstadoForm } from './actions';
import { urlEmbed } from '@/lib/video';

export interface EjercicioDia {
  dayExerciseId: string;
  nombre: string;
  videoUrl: string | null;
  cues: string[] | null;
  bloque: string | null;
  agrupacion: string | null;
  descansoSeg: number | null;
  metodo: string | null;
  seriesObjetivo: number;
  repMin: number;
  repMax: number;
  rirObjetivo: number;
  cargaActual: number | null;
}

function descansoTxt(seg: number | null): string {
  if (!seg) return '';
  if (seg >= 60) return `${Math.round(seg / 60)} min`;
  return `${seg}s`;
}

const inp =
  'w-full rounded-lg border border-neutral-700 px-2 py-1.5 text-base outline-none focus:border-white';

export default function DiaEntreno({
  diaNombre,
  workoutDayId,
  ejercicios,
}: {
  diaNombre: string;
  workoutDayId: string;
  ejercicios: EjercicioDia[];
}) {
  const [state, action, pending] = useActionState<EstadoForm | null, FormData>(registrarSesion, null);

  return (
    <form action={action}>
      <input type="hidden" name="workout_day_id" value={workoutDayId} />

      <Link href="/cliente" className="text-sm text-white">
        ← Mi plan
      </Link>
      <h1 className="mt-1 text-2xl font-bold text-neutral-100">{diaNombre}</h1>
      <p className="text-sm text-neutral-400">
        Registrá cada serie: peso, reps y RIR. Al enviar, tu coach recibe la propuesta de ajuste.
      </p>

      <div className="mt-6 space-y-5">
        {ejercicios.map((e) => {
          const embed = e.videoUrl ? urlEmbed(e.videoUrl) : null;
          return (
            <div key={e.dayExerciseId} className="rounded-xl border border-neutral-800 bg-neutral-900 p-4">
              <div className="flex items-center gap-2">
                <span className="rounded bg-neutral-800 px-1.5 py-0.5 text-xs font-bold text-neutral-400">
                  {e.bloque}
                </span>
                <h2 className="font-semibold text-neutral-100">{e.nombre}</h2>
              </div>
              <p className="mt-1 text-sm font-medium text-white">
                {e.seriesObjetivo} series × {e.repMin}-{e.repMax} reps · RIR {e.rirObjetivo}
              </p>
              <p className="text-xs text-neutral-400">
                {e.agrupacion === 'biserie' ? '🔗 Bi-serie' : 'Serie sola'}
                {e.descansoSeg ? ` · descanso ${descansoTxt(e.descansoSeg)}` : ''}
                {e.metodo ? ` · ${e.metodo}` : ''}
              </p>

              {e.cargaActual == null && (
                <p className="mt-2 rounded-lg bg-neutral-800 p-2 text-xs text-neutral-300">
                  💡 Primera vez: elegí un peso con el que llegues a {e.repMin}-{e.repMax} reps dejando{' '}
                  {e.rirObjetivo} en reserva (RIR {e.rirObjetivo}). Anotá ese peso: será tu punto de partida.
                </p>
              )}

              {embed ? (
                <div className="mt-3 aspect-video w-full overflow-hidden rounded-lg bg-black">
                  <iframe
                    src={embed}
                    title={`Video ${e.nombre}`}
                    className="h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : e.videoUrl ? (
                <a href={e.videoUrl} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm text-white underline">
                  Ver video ↗
                </a>
              ) : null}

              {e.cues && e.cues.length > 0 && (
                <ul className="mt-3 list-disc space-y-0.5 pl-4 text-xs text-neutral-400">
                  {e.cues.map((c, j) => (
                    <li key={j}>{c}</li>
                  ))}
                </ul>
              )}

              {/* Registro de series */}
              <div className="mt-4 space-y-2">
                <div className="grid grid-cols-[2rem_1fr_1fr_1fr] items-center gap-2 text-xs font-medium uppercase text-neutral-500">
                  <span>#</span>
                  <span>Peso</span>
                  <span>Reps</span>
                  <span>RIR</span>
                </div>
                {Array.from({ length: e.seriesObjetivo }).map((_, i) => (
                  <div key={i} className="grid grid-cols-[2rem_1fr_1fr_1fr] items-center gap-2">
                    <span className="text-sm text-neutral-500">{i + 1}</span>
                    <input
                      name={`peso_${e.dayExerciseId}_${i}`}
                      type="number"
                      step="0.5"
                      min="0"
                      defaultValue={e.cargaActual ?? ''}
                      placeholder="kg"
                      className={inp}
                    />
                    <input name={`reps_${e.dayExerciseId}_${i}`} type="number" min="0" placeholder="reps" className={inp} />
                    <input name={`rir_${e.dayExerciseId}_${i}`} type="number" min="0" max="5" placeholder="RIR" className={inp} />
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>

      {state?.error && <p className="mt-4 text-sm text-red-400">{state.error}</p>}

      <button
        type="submit"
        disabled={pending}
        className="sticky bottom-4 mt-6 w-full rounded-lg bg-marca-acento py-3 font-semibold text-black shadow-lg disabled:opacity-60"
      >
        {pending ? 'Enviando…' : 'Terminar y enviar sesión'}
      </button>
    </form>
  );
}
