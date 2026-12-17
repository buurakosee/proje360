'use server';

import { redirect } from 'next/navigation';
import { createSession, destroySession, verifyPassword } from '@/lib/auth';
import { ensureBootstrap } from '@/lib/bootstrap';
import { get, type User } from '@/lib/db';

export async function login(_prev: string | null, fd: FormData): Promise<string | null> {
  ensureBootstrap();
  const email = String(fd.get('email') || '').trim().toLowerCase();
  const password = String(fd.get('password') || '');
  const user = get<User>('SELECT * FROM users WHERE lower(email) = ?', email);
  if (!user || !verifyPassword(password, user.password_hash)) return 'E-posta veya şifre hatalı.';
  await createSession(user.id);
  redirect(user.role === 'superadmin' ? '/admin' : '/panel');
}

export async function logout() {
  await destroySession();
  redirect('/giris');
}
