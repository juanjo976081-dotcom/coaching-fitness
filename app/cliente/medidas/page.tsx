import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSesion } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import MedidasForm from './MedidasForm';

interface Medida {
  fecha: string;
  peso: number | null;
  grasa_pct: number | null;
  cintura: number | null;
  cadera: number | null;
  pecho: number | null;
  brazo: number | null;
  muslo: number | null;
}

const COLUMNAS: { key: keyof Medida; label: string }[] = [
  { key: 'peso', label: 'Peso' },
  { key: 'cintura', label: 'Cintura' },
  { key: 'cadera', label: 'Cadera' },
  { key: 'pecho', label: 'Pecho' },
  { key: 'brazo', label: 'Brazo' },
  { key: 'muslo', label: 'Muslo' },
  { key: 'grasa_pct', label: '% grasa' },
];

function fechaCorta(iso: string): string {
  const d = new Date(iso + 'T00:00:00');
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString('es-CO', { day: '2-digit', month: 'short' });
}

export default async function MedidasPage({
  searchParams,
}: {
  searchParams: Promise<{ ok?: string }>;
}) {
  const { ok } = await searchParams;
  const { user, perfil } = await getSesion();
  if (!user) redirect('/login');
  if (perfil?.rol === 'coach') redirect('/coach');

  const supabase = await createClient();

  const { data: rows } = await supabase
    .from('measurements')
    .select('fecha, peso, grasa_pct, cintura, cadera, pecho, brazo, muslo')
    .eq('client_id', user.id)
    .order('fecha', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(24);
  const historial = (rows ?? []) as Medida[];

  // Delta de la más reciente vs la anterior (para mostrar progreso).
  const ultima = historial[0];
  const previa = historial[1];

  return (
    <main className="mx-auto max-w-md px-4 py-8">
      <Link href="/cliente" className="text-sm text-white">
        ← Mi plan
      </Link>
      <h1 className="mt-1 text-2xl font-bold text-neutral-100">Mis medidas 📏</h1>
      <p className="mt-1 text-sm text-neutral-400">
        Llevá el seguimiento de tu cuerpo en números. Tu coach también las ve.
      </p>

      {ok && (
        <div className="mt-4 rounded-xl border border-neutral-700 bg-neutral-800 p-3 text-sm text-green-400">
          ✅ ¡Medidas guardadas!
        </div>
      )}

      <MedidasForm />

      {historial.length > 0 ? (
        <section className="mt-8">
          <h2 className="font-semibold text-neutral-100">Tu historial</h2>
          {ultima && previa && (
            <div className="mt-2 rounded-xl border border-neutral-800 bg-neutral-900 p-3 text-sm text-neutral-300">
              <p className="text-xs uppercase tracking-wide text-neutral-500">
                Cambio vs. medición anterior
              </p>
              <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1">
                {COLUMNAS.map((c) => {
                  const a = ultima[c.key] as number | null;
                  const b = previa[c.key] as number | null;
                  if (a == null || b == null) return null;
                  const d = Math.round((a - b) * 10) / 10;
                  const signo = d > 0 ? '+' : '';
                  const color = d === 0 ? 'text-neutral-400' : d < 0 ? 'text-green-400' : 'text-amber-400';
                  return (
                    <span key={c.key} className={color}>
                      {c.label}: {signo}
                      {d}
                    </span>
                  );
                })}
              </div>
            </div>
          )}

          <div className="mt-3 overflow-x-auto rounded-xl border border-neutral-800">
            <table className="w-full text-sm text-neutral-300">
              <thead>
                <tr className="text-left text-xs uppercase text-neutral-500">
                  <th className="p-2">Fecha</th>
                  {COLUMNAS.map((c) => (
                    <th key={c.key} className="p-2">
                      {c.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {historial.map((m, i) => (
                  <tr key={i} className="border-t border-neutral-800">
                    <td className="whitespace-nowrap p-2 text-neutral-400">{fechaCorta(m.fecha)}</td>
                    {COLUMNAS.map((c) => (
                      <td key={c.key} className="p-2">
                        {(m[c.key] as number | null) ?? '—'}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <p className="mt-8 text-sm text-neutral-500">
          Todavía no cargaste medidas. Empezá hoy para ver tu progreso con el tiempo.
        </p>
      )}
    </main>
  );
}
