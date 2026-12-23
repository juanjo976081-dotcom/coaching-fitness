import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSesion } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import { guardarVideo } from './actions';

interface EjercicioRow {
  id: string;
  nombre: string;
  grupo_muscular: string | null;
  patron: string | null;
  tipo: 'compuesto' | 'accesorio';
  equipamiento: string | null;
  nivel_minimo: string | null;
  rep_min: number | null;
  rep_max: number | null;
  rir_objetivo: number | null;
  unilateral: boolean;
  cues: string[] | null;
  video_url: string | null;
}

function rango(e: EjercicioRow): string {
  if (e.rep_min == null || e.rep_max == null) return `RIR ${e.rir_objetivo ?? '-'}`;
  return `${e.rep_min}–${e.rep_max} reps · RIR ${e.rir_objetivo ?? '-'}`;
}

// Convierte un link de YouTube/Vimeo en su URL para incrustar (embed).
function urlEmbed(url: string): string | null {
  const yt = url.match(/(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([\w-]{11})/);
  if (yt) return `https://www.youtube.com/embed/${yt[1]}`;
  const vi = url.match(/vimeo\.com\/(\d+)/);
  if (vi) return `https://player.vimeo.com/video/${vi[1]}`;
  return null;
}

function Tarjeta({ e }: { e: EjercicioRow }) {
  const embed = e.video_url ? urlEmbed(e.video_url) : null;

  return (
    <div className="rounded-xl border border-neutral-800 bg-neutral-900 p-4">
      <div className="flex items-start justify-between gap-2">
        <h3 className="font-semibold text-neutral-100">{e.nombre}</h3>
        {e.unilateral && (
          <span className="shrink-0 rounded-full bg-neutral-800 px-2 py-0.5 text-xs text-neutral-400">
            unilateral
          </span>
        )}
      </div>
      <p className="mt-0.5 text-sm text-neutral-400">
        {e.grupo_muscular} · {e.equipamiento}
      </p>
      <p className="mt-1 text-sm font-medium text-white">{rango(e)}</p>

      {e.cues && e.cues.length > 0 && (
        <ul className="mt-2 list-disc space-y-0.5 pl-4 text-xs text-neutral-400">
          {e.cues.map((c, i) => (
            <li key={i}>{c}</li>
          ))}
        </ul>
      )}

      {/* Video */}
      <div className="mt-3 border-t border-slate-100 pt-3">
        {embed ? (
          <div className="aspect-video w-full overflow-hidden rounded-lg bg-black">
            <iframe
              src={embed}
              title={`Video ${e.nombre}`}
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        ) : e.video_url ? (
          <a href={e.video_url} target="_blank" rel="noreferrer" className="text-sm text-white underline">
            Ver video ↗
          </a>
        ) : (
          <p className="text-xs text-neutral-500">Sin video todavía</p>
        )}

        {/* Pegar / cambiar link */}
        <form action={guardarVideo} className="mt-2 flex gap-2">
          <input type="hidden" name="id" value={e.id} />
          <input
            name="url"
            type="url"
            defaultValue={e.video_url ?? ''}
            placeholder="Pegá un link de YouTube/Vimeo"
            className="min-w-0 flex-1 rounded-lg border border-neutral-700 px-2 py-1 text-xs outline-none focus:border-white"
          />
          <button className="shrink-0 rounded-lg bg-slate-800 px-3 py-1 text-xs font-medium text-black">
            Guardar
          </button>
        </form>
      </div>
    </div>
  );
}

export default async function LibreriaPage() {
  const { user, perfil } = await getSesion();
  if (!user) redirect('/login');
  if (perfil?.rol !== 'coach') redirect('/cliente');

  const supabase = await createClient();
  const { data } = await supabase
    .from('exercises')
    .select(
      'id, nombre, grupo_muscular, patron, tipo, equipamiento, nivel_minimo, rep_min, rep_max, rir_objetivo, unilateral, cues, video_url',
    )
    .order('tipo', { ascending: true })
    .order('grupo_muscular', { ascending: true })
    .order('nombre', { ascending: true });

  const ejercicios = (data ?? []) as EjercicioRow[];
  const compuestos = ejercicios.filter((e) => e.tipo === 'compuesto');
  const accesorios = ejercicios.filter((e) => e.tipo === 'accesorio');
  const conVideo = ejercicios.filter((e) => e.video_url).length;

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <header>
        <Link href="/coach" className="text-sm text-white">
          ← Panel
        </Link>
        <h1 className="mt-1 text-2xl font-bold text-neutral-100">Librería de ejercicios</h1>
        <p className="text-sm text-neutral-400">
          {ejercicios.length} ejercicios · {conVideo} con video
        </p>
      </header>

      {ejercicios.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-neutral-700 bg-neutral-900 p-6 text-center text-sm text-neutral-400">
          Todavía no hay ejercicios. Corré la migración <b>0004</b> en Supabase.
        </div>
      ) : (
        <>
          <section className="mt-8">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-neutral-500">
              Compuestos ({compuestos.length})
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {compuestos.map((e) => (
                <Tarjeta key={e.id} e={e} />
              ))}
            </div>
          </section>

          <section className="mt-8">
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-neutral-500">
              Accesorios ({accesorios.length})
            </h2>
            <div className="grid gap-3 sm:grid-cols-2">
              {accesorios.map((e) => (
                <Tarjeta key={e.id} e={e} />
              ))}
            </div>
          </section>
        </>
      )}
    </main>
  );
}
