import Link from 'next/link';
import { urlEmbed } from '@/lib/video';

export interface FaseRun {
  nombre: string;
  duracionMin: number;
  ritmo?: string;
  sensacion?: string;
  descripcion: string;
  videoUrl?: string;
}

export interface SesionRunning {
  titulo: string;
  zona: string;
  ritmoTxt: string;
  duracionMin: number;
  fases: FaseRun[];
}

export default function DiaRunning({ sesion }: { sesion: SesionRunning }) {
  return (
    <>
      <Link href="/cliente" className="text-sm text-marca-acento">
        ← Mi plan
      </Link>
      <h1 className="mt-1 text-2xl font-bold text-slate-900">🏃 {sesion.titulo}</h1>
      <p className="text-sm text-slate-500">
        {sesion.zona} · ~{sesion.duracionMin} min en total
      </p>

      <div className="mt-6 space-y-4">
        {sesion.fases.map((f, i) => {
          const embed = f.videoUrl ? urlEmbed(f.videoUrl) : null;
          return (
            <div key={i} className="rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-semibold text-slate-900">{f.nombre}</h2>
                <span className="shrink-0 text-sm text-slate-500">{f.duracionMin} min</span>
              </div>
              {(f.ritmo || f.sensacion) && (
                <p className="mt-1 text-sm font-medium text-marca-acento">
                  {f.ritmo ? `Ritmo ${f.ritmo}` : ''}
                  {f.ritmo && f.sensacion ? ' · ' : ''}
                  {f.sensacion ? `Sensación: ${f.sensacion}` : ''}
                </p>
              )}
              <p className="mt-1 text-sm text-slate-600">{f.descripcion}</p>
              {embed && (
                <div className="mt-3 aspect-video w-full overflow-hidden rounded-lg bg-black">
                  <iframe
                    src={embed}
                    title={f.nombre}
                    className="h-full w-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
    </>
  );
}
