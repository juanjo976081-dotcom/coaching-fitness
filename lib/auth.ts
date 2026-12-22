import { createClient } from '@/lib/supabase/server';
import type { Nivel, Sexo } from '@/engine/types';

export type Rol = 'coach' | 'cliente';

export interface Perfil {
  id: string;
  rol: Rol;
  nombre: string | null;
}

/** Devuelve el usuario autenticado y su perfil (rol, nombre), o nulos si no hay sesión. */
export async function getSesion(): Promise<{ user: { id: string; email?: string } | null; perfil: Perfil | null }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return { user: null, perfil: null };

  const { data: perfil } = await supabase
    .from('profiles')
    .select('id, rol, nombre')
    .eq('id', user.id)
    .single();

  return { user, perfil: (perfil as Perfil | null) };
}

// Re-export para uso futuro en la UI.
export type { Nivel, Sexo };
