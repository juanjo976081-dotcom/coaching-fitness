import { redirect } from 'next/navigation';
import { getSesion } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import DiaEntreno, { type EjercicioDia } from './DiaEntreno';
import DiaRunning, { type SesionRunning } from './DiaRunning';

interface Fila {
  id: string;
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

export default async function DiaPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { user, perfil } = await getSesion();
  if (!user) redirect('/login');
  if (perfil?.rol === 'coach') redirect('/coach');

  const supabase = await createClient();

  const { data: dia } = await supabase
    .from('workout_days')
    .select(
      'id, nombre, tipo, running, day_exercises(id, orden, series_objetivo, rep_min, rep_max, rir_objetivo, carga_actual, bloque, agrupacion, descanso_seg, metodo, exercises(nombre, video_url, cues))',
    )
    .eq('id', id)
    .maybeSingle();

  if (!dia) redirect('/cliente');

  // Día de running: vista por fases (sin registro de series).
  if (dia.tipo === 'running' && dia.running) {
    return (
      <main className="mx-auto max-w-md px-4 py-8">
        <DiaRunning sesion={dia.running as unknown as SesionRunning} />
      </main>
    );
  }

  const filas = [...((dia.day_exercises ?? []) as unknown as Fila[])].sort((a, b) => a.orden - b.orden);

  const ejercicios: EjercicioDia[] = filas.map((f) => ({
    dayExerciseId: f.id,
    nombre: f.exercises?.nombre ?? 'Ejercicio',
    videoUrl: f.exercises?.video_url ?? null,
    cues: f.exercises?.cues ?? null,
    bloque: f.bloque,
    agrupacion: f.agrupacion,
    descansoSeg: f.descanso_seg,
    metodo: f.metodo,
    seriesObjetivo: f.series_objetivo,
    repMin: f.rep_min,
    repMax: f.rep_max,
    rirObjetivo: f.rir_objetivo,
    cargaActual: f.carga_actual,
  }));

  return (
    <main className="mx-auto max-w-md px-4 py-8">
      <DiaEntreno diaNombre={dia.nombre} workoutDayId={id} ejercicios={ejercicios} />
    </main>
  );
}
