import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSesion } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';

export default async function ClientesPage() {
  const { user, perfil } = await getSesion();
  if (!user) redirect('/login');
  if (perfil?.rol !== 'coach') redirect('/cliente');

  const supabase = await createClient();

  const { data: detalles } = await supabase
    .from('client_details')
    .select('id, objetivo, nivel')
    .eq('coach_id', user.id);

  const lista = detalles ?? [];
  const ids = lista.map((d) => d.id as string);

  const { data: perfiles } = ids.length
    ? await supabase.from('profiles').select('id, nombre').in('id', ids)
    : { data: [] as { id: string; nombre: string | null }[] };
  const nombrePorId = new Map((perfiles ?? []).map((p) => [p.id, p.nombre]));

  const { data: assess } = ids.length
    ? await supabase
        .from('assessments')
        .select('client_id, estado, created_at')
        .in('client_id', ids)
        .order('created_at', { ascending: false })
    : { data: [] as { client_id: string; estado: string; created_at: string }[] };
  const estadoPorCliente = new Map<string, string>();
  for (const a of assess ?? []) {
    if (!estadoPorCliente.has(a.client_id)) estadoPorCliente.set(a.client_id, a.estado);
  }

  function badge(clienteId: string, nivel: string | null) {
    const estado = estadoPorCliente.get(clienteId);
    if (!estado) return <span className="text-xs text-neutral-500">Sin testeo</span>;
    if (estado === 'pendiente')
      return <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-300">Testeo por revisar</span>;
    return (
      <span className="rounded-full bg-green-500/15 px-2 py-0.5 text-xs font-medium text-green-300">
        Revisado{nivel ? ` · ${nivel}` : ''}
      </span>
    );
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <Link href="/coach" className="text-sm text-white">
        ← Panel
      </Link>
      <h1 className="mt-1 text-2xl font-bold text-neutral-100">Clientes</h1>
      <p className="text-sm text-neutral-400">{lista.length} cliente(s)</p>

      {lista.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-neutral-700 bg-neutral-900 p-6 text-center text-sm text-neutral-400">
          Todavía no tenés clientes. Cuando alguien se registre y complete su cuestionario, aparece acá.
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {lista.map((d) => (
            <li key={d.id}>
              <Link
                href={`/coach/clientes/${d.id}`}
                className="flex items-center justify-between rounded-xl border border-neutral-800 bg-neutral-900 p-4 transition hover:border-white"
              >
                <div>
                  <p className="font-semibold text-neutral-100">{nombrePorId.get(d.id) ?? 'Cliente'}</p>
                  <p className="text-sm text-neutral-400">{d.objetivo}</p>
                </div>
                {badge(d.id, d.nivel as string | null)}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
