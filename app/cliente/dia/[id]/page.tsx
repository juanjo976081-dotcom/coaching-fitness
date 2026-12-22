import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSesion } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { urlEmbed } from '@/lib/video';

interface Ejercicio {
  orden: number;
  series_objetivo: number;
  rep_min: number;
  rep_max: number;
  rir_objetivo: number;
  carga_actual: number | null;
  bloque: string | null;
  agrupacion: string | null;
  descanso_seg: number | null;
  metodo: string | null;
  exercises: { nombre: string; video_url: string | null; cues: string[] | null } | null;
}

function descansoTxt(seg: number | null): string {
  if (!seg) return '';
  if (seg >= 60) return `${Math.round(seg / 60)} min`;
  return `${seg}s`;
}

export default async function DiaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, perfil } = await getSesion();
  if (!user) redirect('/login');
  if (perfil?.rol === 'coach') redirect('/coach');

  const supabase = await createClient();

  // RLS garantiza que solo pueda ver días de su propio plan.
  const { data: dia } = await supabase
    .from('workout_days')
    .select(
      'id, nombre, day_exercises(orden, series_objetivo, rep_min, rep_max, rir_objetivo, carga_actual, bloque, agrupacion, descanso_seg, metodo, exercises(nombre, video_url, cues))',
    )
    .eq('id', id)
    .maybeSingle();

  if (!dia) redirect('/cliente');

  const ejercicios = [...((dia.day_exercises ?? []) as unknown as Ejercicio[])].sort(
    (a, b) => a.orden - b.orden,
  );

  return (
    <main className="mx-auto max-w-md px-4 py-8">
      <Link href="/cliente" className="text-sm text-marca-acento">
        ← Mi plan
      </Link>
      <h1 className="mt-1 text-2xl font-bold text-slate-900">{dia.nombre}</h1>
      <p className="text-sm text-slate-500">{ejercicios.length} ejercicios</p>

      <div className="mt-6 space-y-5">
        {ejercicios.map((e, i) => {
          const embed = e.exercises?.video_url ? urlEmbed(e.exercises.video_url) : null;
          return (
            <div key={i} className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center gap-2">
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-bold text-slate-500">
                  {e.bloque}
                </span>
                <h2 className="font-semibold text-slate-900">{e.exercises?.nombre ?? 'Ejercicio'}</h2>
              </div>

              {/* Dosificación */}
              <p className="mt-1 text-sm font-medium text-marca-acento">
                {e.series_objetivo} series × {e.rep_min}-{e.rep_max} reps · RIR {e.rir_objetivo}
                {e.carga_actual != null ? ` · ${e.carga_actual} kg` : ''}
              </p>
              <p className="text-xs text-slate-500">
                {e.agrupacion === 'biserie' ? '🔗 Bi-serie (encadenado)' : 'Serie sola'}
                {e.descanso_seg ? ` · descanso ${descansoTxt(e.descanso_seg)}` : ''}
                {e.metodo ? ` · ${e.metodo}` : ''}
              </p>

              {/* Video */}
              {embed ? (
                <div className="mt-3 aspect-video w-full overflow-hidden rounded-lg bg-black">
                  <iframe
                    src={embed}
                    title={`Video ${e.exercises?.nombre ?? ''}`}
                    className="h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              ) : e.exercises?.video_url ? (
                <a href={e.exercises.video_url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-sm text-marca-acento underline">
                  Ver video ↗
                </a>
              ) : null}

              {/* Cues */}
              {e.exercises?.cues && e.exercises.cues.length > 0 && (
                <ul className="mt-3 list-disc space-y-0.5 pl-4 text-xs text-slate-500">
                  {e.exercises.cues.map((c, j) => (
                    <li key={j}>{c}</li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </main>
  );
}
