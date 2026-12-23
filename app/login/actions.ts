'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';

export interface EstadoForm {
  error?: string;
  ok?: string;
  emailEnviado?: string; // correo al que se mandó la confirmación (muestra la pantalla "revisá tu correo")
}

export async function login(_prev: EstadoForm | null, formData: FormData): Promise<EstadoForm> {
  const supabase = await createClient();
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');

  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: traducirError(error.message) };

  revalidatePath('/', 'layout');
  redirect('/');
}

export async function signup(_prev: EstadoForm | null, formData: FormData): Promise<EstadoForm> {
  const supabase = await createClient();
  const email = String(formData.get('email') ?? '').trim();
  const password = String(formData.get('password') ?? '');
  const nombre = String(formData.get('nombre') ?? '').trim();

  if (password.length < 6) return { error: 'La contraseña debe tener al menos 6 caracteres.' };

  const { error } = await supabase.auth.signUp({
    email,
    password,
    options: { data: { nombre } },
  });
  if (error) return { error: traducirError(error.message) };

  return { emailEnviado: email };
}

// Reenvía el correo de confirmación (por si no llegó o cayó en spam).
export async function reenviarConfirmacion(
  _prev: EstadoForm | null,
  formData: FormData,
): Promise<EstadoForm> {
  const supabase = await createClient();
  const email = String(formData.get('email') ?? '').trim();
  if (!email) return { error: 'Falta el correo.' };
  const { error } = await supabase.auth.resend({ type: 'signup', email });
  if (error) return { error: traducirError(error.message), emailEnviado: email };
  return { ok: 'Te reenviamos el correo. Revisá tu bandeja y el spam.', emailEnviado: email };
}

export async function signOut(): Promise<void> {
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath('/', 'layout');
  redirect('/login');
}

function traducirError(msg: string): string {
  if (/invalid login credentials/i.test(msg)) return 'Correo o contraseña incorrectos.';
  if (/already registered/i.test(msg)) return 'Ese correo ya tiene una cuenta.';
  if (/email not confirmed/i.test(msg)) return 'Tenés que confirmar tu correo antes de entrar.';
  return msg;
}
