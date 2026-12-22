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
    if (!estado) return <span className="text-xs text-slate-400">Sin testeo</span>;
    if (estado === 'pendiente')
      return <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-medium text-amber-700">Testeo por revisar</span>;
    return (
      <span className="rounded-full bg-green-100 px-2 py-0.5 text-xs font-medium text-green-700">
        Revisado{nivel ? ` · ${nivel}` : ''}
      </span>
    );
  }

  return (
    <main className="mx-auto max-w-2xl px-4 py-8">
      <Link href="/coach" className="text-sm text-marca-acento">
        ← Panel
      </Link>
      <h1 className="mt-1 text-2xl font-bold text-slate-900">Clientes</h1>
      <p className="text-sm text-slate-500">{lista.length} cliente(s)</p>

      {lista.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-slate-300 bg-white p-6 text-center text-sm text-slate-500">
          Todavía no tenés clientes. Cuando alguien se registre y complete su cuestionario, aparece acá.
        </div>
      ) : (
        <ul className="mt-6 space-y-3">
          {lista.map((d) => (
            <li key={d.id}>
              <Link
                href={`/coach/clientes/${d.id}`}
                className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-4 transition hover:border-marca-acento"
              >
                <div>
                  <p className="font-semibold text-slate-900">{nombrePorId.get(d.id) ?? 'Cliente'}</p>
                  <p className="text-sm text-slate-500">{d.objetivo}</p>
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
