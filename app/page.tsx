import { redirect } from 'next/navigation';
import { getSesion } from '@/lib/auth';

// Raíz: enruta según rol.
export default async function Home() {
  const { user, perfil } = await getSesion();
  if (!user) redirect('/login');
  if (perfil?.rol === 'coach') redirect('/coach');
  redirect('/cliente');
}
