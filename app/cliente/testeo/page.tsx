import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSesion } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';

// Marcador de posición — el testeo completo (fuerza, medidas, Cooper) se construye
// en la rebanada 5b.
export default async function TesteoPage() {
  const { user, perfil } = await getSesion();
  if (!user) redirect('/login');
  if (perfil?.rol === 'coach') redirect('/coach');

  const supabase = await createClient();
  const { data: detalle } = await supabase
    .from('client_details')
    .select('id, objetivo, dias_disponibles, equipamiento')
    .eq('id', user.id)
    .maybeSingle();
  if (!detalle) redirect('/cliente/onboarding');

  return (
    <main className="mx-auto max-w-md px-4 py-10">
      <h1 className="text-2xl font-bold text-slate-900">Tu testeo inicial</h1>
      <p className="mt-2 text-sm text-slate-600">
        El siguiente paso es el testeo: medidas, test de fuerza por RIR y test de Cooper. Lo estamos
        preparando (rebanada 5b).
      </p>

      <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5 text-sm text-slate-600">
        <p className="font-medium text-slate-900">Tus datos quedaron guardados:</p>
        <ul className="mt-2 space-y-1">
          <li>🎯 Objetivo: {detalle.objetivo}</li>
          <li>📅 Días/semana: {detalle.dias_disponibles}</li>
          <li>🏋️ Equipo: {detalle.equipamiento}</li>
        </ul>
      </div>

      <Link href="/cliente" className="mt-6 inline-block text-sm text-marca-acento">
        ← Volver
      </Link>
    </main>
  );
}
