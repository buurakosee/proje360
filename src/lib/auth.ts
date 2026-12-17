import 'server-only';
import crypto from 'node:crypto';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { get, run, type Firm, type Project, type User } from './db';
import { ensureBootstrap } from './bootstrap';

const COOKIE = 'p360_session';
const SESSION_DAYS = 14;

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const test = crypto.scryptSync(password, salt, 64);
  const known = Buffer.from(hash, 'hex');
  return known.length === test.length && crypto.timingSafeEqual(known, test);
}

export async function createSession(userId: number) {
  const token = crypto.randomBytes(32).toString('hex');
  const expires = new Date(Date.now() + SESSION_DAYS * 86400_000);
  run('INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)', token, userId, expires.toISOString());
  const jar = await cookies();
  jar.set(COOKIE, token, { httpOnly: true, sameSite: 'lax', secure: process.env.NODE_ENV === 'production', expires, path: '/' });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (token) run('DELETE FROM sessions WHERE token = ?', token);
  jar.delete(COOKIE);
}

export async function currentUser(): Promise<User | null> {
  ensureBootstrap();
  const jar = await cookies();
  const token = jar.get(COOKIE)?.value;
  if (!token) return null;
  const row = get<User & { expires_at: string }>(
    'SELECT u.*, s.expires_at FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token = ?',
    token,
  );
  if (!row || new Date(row.expires_at) < new Date()) return null;
  return row;
}

/** Firma kullanıcısı gerektirir. Süper yönetici bir firmanın paneline "firma adına giriş" ile girebilir. */
export async function requireFirmUser(): Promise<{ user: User; firm: Firm }> {
  const user = await currentUser();
  if (!user) redirect('/giris');
  let firmId = user.firm_id;
  if (user.role === 'superadmin') {
    const jar = await cookies();
    const imp = Number(jar.get('p360_impersonate')?.value || 0);
    if (!imp) redirect('/admin');
    firmId = imp;
  }
  const firm = get<Firm>('SELECT * FROM firms WHERE id = ?', firmId);
  if (!firm) redirect('/giris');
  return { user, firm };
}

export async function requireSuperAdmin(): Promise<User> {
  const user = await currentUser();
  if (!user) redirect('/giris');
  if (user.role !== 'superadmin') redirect('/panel');
  return user;
}

/** Projeye erişim kontrolü: proje bu firmaya ait olmalı. */
export async function requireProject(projectId: number): Promise<{ user: User; firm: Firm; project: Project }> {
  const { user, firm } = await requireFirmUser();
  const project = get<Project>('SELECT * FROM projects WHERE id = ? AND firm_id = ?', projectId, firm.id);
  if (!project) redirect('/panel');
  return { user, firm, project };
}
