import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSesion } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';

export default async function BienvenidaPage() {
  const { user, perfil } = await getSesion();
  if (!user) redirect('/login');
  if (perfil?.rol === 'coach') redirect('/coach');

  const supabase = await createClient();
  const { data: det } = await supabase
    .from('client_details')
    .select('objetivo')
    .eq('id', user.id)
    .maybeSingle();
  const objetivo = (det?.objetivo as string | null) ?? '';
  const esRunning = objetivo === 'Correr una carrera' || objetivo === 'Mejorar mi running';

  const pasos = [
    {
      t: 'Contanos de vos y elegí cómo arrancar',
      d: esRunning
        ? 'Cargás tus medidas. Si ya corrés, hacés un test de Cooper; si estás empezando, arrancás sin él y lo hacés más adelante.'
        : 'Cargás tus medidas. Si ya entrenás, hacés un test de fuerza rápido; si estás empezando, arrancás sin pesos y los vas cargando en tu primera semana.',
    },
    {
      t: 'Tu plan se arma a tu medida',
      d: 'Según tu objetivo, tu nivel y tu equipo. Si empezás de cero, lo ves al instante; tu coach lo revisa y lo afina.',
    },
    {
      t: 'Entrená y registrá',
      d: 'Abrí el día que te toca, mirá el video de cada ejercicio y registrá lo que hiciste.',
    },
    {
      t: 'Seguí tu progreso',
      d: 'Marcá tu asistencia (racha 🔥), subí tus fotos del mes y mirá cómo mejorás. Tu coach ajusta todo.',
    },
  ];

  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <p className="text-lg font-extrabold tracking-tight text-neutral-100">
        PRJCT180<span className="text-neutral-100">.</span>
      </p>
      <h1 className="mt-4 text-2xl font-bold text-neutral-100">Cómo funciona 👇</h1>
      <p className="mt-1 text-sm text-neutral-400">En 4 pasos simples. Tu coach te acompaña en todo.</p>

      <ol className="mt-6 space-y-4">
        {pasos.map((p, i) => (
          <li key={i} className="flex gap-3 rounded-xl border border-neutral-800 bg-neutral-900 p-4">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-marca-acento text-sm font-bold text-black">
              {i + 1}
            </span>
            <div>
              <p className="font-semibold text-neutral-100">{p.t}</p>
              <p className="mt-0.5 text-sm text-neutral-400">{p.d}</p>
            </div>
          </li>
        ))}
      </ol>

      <Link
        href="/cliente"
        className="mt-8 block w-full rounded-lg bg-marca-acento py-3 text-center font-semibold text-black"
      >
        Empezar
      </Link>
    </main>
  );
}
