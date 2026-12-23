'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { createClient } from '@/lib/supabase/client';

interface Afirmacion {
  id: string;
  texto: string;
}

const SUGERENCIAS = [
  'Soy una persona disciplinada y constante.',
  'Entreno porque me respeto.',
  'Cada día me acerco a la mejor versión de mí.',
  'Soy fuerte de cuerpo y de mente.',
];

export default function MotivacionPage() {
  const [afirmaciones, setAfirmaciones] = useState<Afirmacion[]>([]);
  const [nueva, setNueva] = useState('');
  const [referenteUrl, setReferenteUrl] = useState<string | null>(null);
  const [estado, setEstado] = useState<string | null>(null);

  const supabase = createClient();

  useEffect(() => {
    (async () => {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) return;
      const { data: afs } = await supabase
        .from('afirmaciones')
        .select('id, texto')
        .eq('client_id', user.id)
        .order('created_at');
      setAfirmaciones((afs ?? []) as Afirmacion[]);
      const { data: det } = await supabase
        .from('client_details')
        .select('referente_path')
        .eq('id', user.id)
        .maybeSingle();
      const path = (det?.referente_path as string | null) ?? null;
      if (path) {
        const { data: signed } = await supabase.storage.from('progreso').createSignedUrl(path, 3600);
        setReferenteUrl(signed?.signedUrl ?? null);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function agregar(texto: string) {
    const t = texto.trim();
    if (!t) return;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;
    const { data, error } = await supabase
      .from('afirmaciones')
      .insert({ client_id: user.id, texto: t })
      .select('id, texto')
      .single();
    if (!error && data) {
      setAfirmaciones((a) => [...a, data as Afirmacion]);
      setNueva('');
    }
  }

  async function eliminar(id: string) {
    await supabase.from('afirmaciones').delete().eq('id', id);
    setAfirmaciones((a) => a.filter((x) => x.id !== id));
  }

  async function subirReferente(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setEstado('Subiendo…');
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      setEstado('Tu sesión expiró.');
      return;
    }
    const ext = (file.name.split('.').pop() || 'jpg').toLowerCase();
    const path = `${user.id}/referente.${ext}`;
    const { error } = await supabase.storage
      .from('progreso')
      .upload(path, file, { upsert: true, contentType: file.type });
    if (error) {
      setEstado('No se pudo subir: ' + error.message);
      return;
    }
    await supabase.from('client_details').update({ referente_path: path }).eq('id', user.id);
    const { data: signed } = await supabase.storage.from('progreso').createSignedUrl(path, 3600);
    setReferenteUrl(signed?.signedUrl ?? null);
    setEstado(null);
  }

  return (
    <main className="mx-auto max-w-md px-4 py-8">
      <Link href="/cliente" className="text-sm text-white">
        ← Mi plan
      </Link>
      <h1 className="mt-1 text-2xl font-bold text-neutral-100">Tu motivación 🔥</h1>
      <p className="mt-1 text-sm text-neutral-400">
        El cambio empieza en tu identidad: visualizá quién querés ser y afirmalo cada día.
      </p>

      {/* REFERENTE */}
      <section className="mt-6">
        <h2 className="font-semibold text-neutral-100">Tu referente</h2>
        <p className="text-sm text-neutral-400">Una foto de cómo querés estar. La vas a ver cada mañana.</p>
        {referenteUrl && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={referenteUrl} alt="Mi referente" className="mt-3 w-full rounded-xl object-cover" />
        )}
        <label className="mt-3 block">
          <span className="text-sm text-neutral-300">{referenteUrl ? 'Cambiar foto' : 'Subir foto'}</span>
          <input
            type="file"
            accept="image/*"
            onChange={subirReferente}
            className="mt-1 w-full rounded-lg border border-neutral-700 px-3 py-2 text-sm"
          />
        </label>
        {estado && <p className="mt-1 text-sm text-neutral-400">{estado}</p>}
      </section>

      {/* AFIRMACIONES */}
      <section className="mt-8">
        <h2 className="font-semibold text-neutral-100">Tus afirmaciones</h2>
        <p className="text-sm text-neutral-400">
          Escribilas en presente, como si ya fueran verdad. Cada día te mostramos una.
        </p>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            agregar(nueva);
          }}
          className="mt-3 flex gap-2"
        >
          <input
            value={nueva}
            onChange={(e) => setNueva(e.target.value)}
            placeholder="Ej. Soy constante y disciplinado"
            className="min-w-0 flex-1 rounded-lg border border-neutral-700 px-3 py-2 text-sm"
          />
          <button className="shrink-0 rounded-lg bg-marca-acento px-4 py-2 text-sm font-semibold text-black">
            Agregar
          </button>
        </form>

        {afirmaciones.length === 0 ? (
          <div className="mt-4">
            <p className="text-sm text-neutral-500">¿Sin ideas? Tocá una para agregarla:</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {SUGERENCIAS.map((s) => (
                <button
                  key={s}
                  onClick={() => agregar(s)}
                  className="rounded-full border border-neutral-700 px-3 py-1 text-xs text-neutral-300"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <ul className="mt-4 space-y-2">
            {afirmaciones.map((a) => (
              <li
                key={a.id}
                className="flex items-center justify-between rounded-lg border border-neutral-800 bg-neutral-900 p-3 text-sm text-neutral-100"
              >
                <span>{a.texto}</span>
                <button onClick={() => eliminar(a.id)} className="shrink-0 text-xs text-neutral-500">
                  Quitar
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}
