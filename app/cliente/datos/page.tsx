import Link from 'next/link';
import { redirect } from 'next/navigation';
import { getSesion } from '@/lib/auth';
import { createClient } from '@/lib/supabase/server';
import DatosForm, { type DatosActuales } from './DatosForm';
import { cancelarSolicitud } from './actions';

interface Pendiente {
  objetivo: string | null;
  dias_disponibles: number | null;
  equipamiento: string | null;
  lesiones: string | null;
  carrera_distancia: string | null;
  carrera_fecha: string | null;
  motivo: string | null;
  created_at: string;
}

export default async function DatosPage({
  searchParams,
}: {
  searchParams: Promise<{ enviado?: string }>;
}) {
  const { enviado } = await searchParams;
  const { user, perfil } = await getSesion();
  if (!user) redirect('/login');
  if (perfil?.rol === 'coach') redirect('/coach');

  const supabase = await createClient();

  const { data: det } = await supabase
    .from('client_details')
    .select('objetivo, dias_disponibles, equipamiento, lesiones, carrera_distancia, carrera_fecha')
    .eq('id', user.id)
    .maybeSingle();
  if (!det) redirect('/cliente/onboarding');

  const actuales: DatosActuales = {
    objetivo: (det.objetivo as string | null) ?? 'Recomposición corporal',
    dias_disponibles: (det.dias_disponibles as number | null) ?? null,
    equipamiento: (det.equipamiento as string | null) ?? 'Gimnasio completo',
    lesiones: (det.lesiones as string | null) ?? '',
    carrera_distancia: (det.carrera_distancia as string | null) ?? '',
    carrera_fecha: (det.carrera_fecha as string | null) ?? '',
  };

  // ¿Hay una solicitud pendiente?
  const { data: pendRow } = await supabase
    .from('cambios_perfil')
    .select('objetivo, dias_disponibles, equipamiento, lesiones, carrera_distancia, carrera_fecha, motivo, created_at')
    .eq('client_id', user.id)
    .eq('estado', 'pendiente')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  const pendiente = pendRow as Pendiente | null;

  return (
    <main className="mx-auto max-w-md px-4 py-8">
      <Link href="/cliente" className="text-sm text-white">
        ← Mi plan
      </Link>
      <h1 className="mt-1 text-2xl font-bold text-neutral-100">Mis datos ⚙️</h1>
      <p className="mt-1 text-sm text-neutral-400">
        Acá podés pedir cambios en tu plan y actualizar tus medidas.
      </p>

      {/* Acceso a medidas */}
      <Link
        href="/cliente/medidas"
        className="mt-5 flex items-center justify-between rounded-xl border border-neutral-800 bg-neutral-900 p-4 text-sm font-medium text-white transition hover:border-white"
      >
        <span>📏 Actualizar mis medidas</span>
        <span>→</span>
      </Link>

      {/* Datos actuales */}
      <section className="mt-6 rounded-xl border border-neutral-800 bg-neutral-900 p-4 text-sm text-neutral-300">
        <h2 className="mb-2 font-semibold text-neutral-100">Tu plan actual</h2>
        <p>🎯 Objetivo: {actuales.objetivo}</p>
        {actuales.objetivo === 'Correr una carrera' && (
          <p>
            🏁 Carrera: {actuales.carrera_distancia || '—'}
            {actuales.carrera_fecha ? ` · ${actuales.carrera_fecha}` : ''}
          </p>
        )}
        <p>📅 Días/semana: {actuales.dias_disponibles ?? '—'}</p>
        <p>🏋️ Equipo: {actuales.equipamiento}</p>
        {actuales.lesiones && <p>⚠️ Lesiones: {actuales.lesiones}</p>}
      </section>

      {enviado && (
        <div className="mt-4 rounded-xl border border-neutral-700 bg-neutral-800 p-3 text-sm text-green-400">
          ✅ Solicitud enviada. Tu coach la va a revisar.
        </div>
      )}

      {pendiente ? (
        <section className="mt-6 rounded-xl border border-amber-500/40 bg-neutral-900 p-4">
          <h2 className="font-semibold text-amber-300">⏳ Tenés una solicitud pendiente</h2>
          <p className="mt-1 text-xs text-neutral-400">
            Tu coach todavía no la aprobó. Esto es lo que pediste:
          </p>
          <div className="mt-2 space-y-0.5 text-sm text-neutral-300">
            <p>🎯 Objetivo: {pendiente.objetivo ?? '—'}</p>
            {pendiente.objetivo === 'Correr una carrera' && (
              <p>
                🏁 Carrera: {pendiente.carrera_distancia ?? '—'}
                {pendiente.carrera_fecha ? ` · ${pendiente.carrera_fecha}` : ''}
              </p>
            )}
            <p>📅 Días/semana: {pendiente.dias_disponibles ?? '—'}</p>
            <p>🏋️ Equipo: {pendiente.equipamiento ?? '—'}</p>
            {pendiente.lesiones && <p>⚠️ Lesiones: {pendiente.lesiones}</p>}
            {pendiente.motivo && <p className="text-neutral-400">💬 {pendiente.motivo}</p>}
          </div>
          <form action={cancelarSolicitud} className="mt-3">
            <button className="rounded-lg border border-neutral-700 px-3 py-1.5 text-sm text-neutral-300">
              Cancelar solicitud
            </button>
          </form>
          <p className="mt-2 text-xs text-neutral-500">
            Si querés cambiar lo que pediste, cancelá y enviá una nueva.
          </p>
        </section>
      ) : (
        <section className="mt-6">
          <h2 className="font-semibold text-neutral-100">Pedir un cambio en mi plan</h2>
          <p className="mt-1 text-xs text-neutral-400">
            Cambiá lo que necesites (objetivo, días, equipo, lesiones) y tu coach lo aprueba.
          </p>
          <DatosForm actuales={actuales} />
        </section>
      )}
    </main>
  );
}
