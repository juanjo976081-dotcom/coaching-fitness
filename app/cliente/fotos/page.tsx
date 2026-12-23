'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';

const tipos = ['frente', 'lado', 'espalda'] as const;

export default function FotosPage() {
  const router = useRouter();
  const [estado, setEstado] = useState<string | null>(null);
  const [cargando, setCargando] = useState(false);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setCargando(true);
    setEstado(null);
    const form = e.currentTarget;
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setEstado('Tu sesión expiró, volvé a iniciar sesión.');
      setCargando(false);
      return;
    }
    const mes = new Date().toISOString().slice(0, 7); // YYYY-MM
    const paths: Record<string, string | null> = { frente: null, lado: null, espalda: null };

    try {
      for (const t of tipos) {
        const input = form.elements.namedItem(t) as HTMLInputElement | null;
        const file = input?.files?.[0];
        if (!file) continue;
        const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
        const path = `${user.id}/${mes}/${t}.${ext}`;
        const { error } = await supabase.storage
          .from('progreso')
          .upload(path, file, { upsert: true, contentType: file.type });
        if (error) throw error;
        paths[t] = path;
      }

      if (!paths.frente && !paths.lado && !paths.espalda) {
        setEstado('Subí al menos una foto.');
        setCargando(false);
        return;
      }

      const { error } = await supabase.from('fotos_progreso').upsert(
        {
          client_id: user.id,
          mes,
          frente_path: paths.frente,
          lado_path: paths.lado,
          espalda_path: paths.espalda,
        },
        { onConflict: 'client_id,mes' },
      );
      if (error) throw error;

      router.push('/cliente');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'intentá de nuevo';
      setEstado('No se pudieron subir las fotos: ' + msg);
    } finally {
      setCargando(false);
    }
  }

  const campo = (t: (typeof tipos)[number], titulo: string) => (
    <div>
      <label className="block text-sm font-medium text-neutral-200 capitalize" htmlFor={t}>
        {titulo}
      </label>
      <input
        id={t}
        name={t}
        type="file"
        accept="image/*"
        className="mt-1 w-full rounded-lg border border-neutral-700 px-3 py-2 text-sm"
      />
    </div>
  );

  return (
    <main className="mx-auto max-w-md px-4 py-8">
      <Link href="/cliente" className="text-sm text-white">
        ← Mi plan
      </Link>
      <h1 className="mt-1 text-2xl font-bold text-neutral-100">Fotos del mes 📸</h1>

      <div className="mt-3 rounded-xl border border-neutral-800 bg-neutral-900 p-4 text-sm text-neutral-200">
        <p className="font-medium text-neutral-100">Cómo tomarlas (importante para comparar bien):</p>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>Cuerpo completo, en <b>ropa interior o vestido de baño</b> (que se vea lo mejor posible el físico).</li>
          <li>Tres tomas: <b>de frente, de lado y de espalda</b>.</li>
          <li>Buena luz, fondo liso, misma distancia y pose cada mes.</li>
          <li>Son privadas; solo las ve tu coach para seguir tus cambios.</li>
        </ul>
      </div>

      <form onSubmit={onSubmit} className="mt-6 space-y-4">
        {campo('frente', 'Foto de frente')}
        {campo('lado', 'Foto de lado')}
        {campo('espalda', 'Foto de espalda')}

        {estado && estado !== 'ok' && <p className="text-sm text-red-400">{estado}</p>}

        <button
          type="submit"
          disabled={cargando}
          className="w-full rounded-lg bg-marca-acento py-2.5 font-semibold text-black disabled:opacity-60"
        >
          {cargando ? 'Subiendo…' : 'Guardar mis fotos'}
        </button>
      </form>
    </main>
  );
}
