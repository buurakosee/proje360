'use server';

import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { hashPassword, requireSuperAdmin } from '@/lib/auth';
import { get, PLANS, run, slugify } from '@/lib/db';

export async function createFirm(fd: FormData) {
  await requireSuperAdmin();
  const name = String(fd.get('name') || '').trim();
  const email = String(fd.get('email') || '').trim().toLowerCase();
  const password = String(fd.get('password') || '');
  const plan = PLANS[String(fd.get('plan'))] ? String(fd.get('plan')) : 'baslangic';
  if (!name || !email || password.length < 8) redirect('/admin?hata=eksik');
  if (get('SELECT id FROM users WHERE lower(email) = ?', email)) redirect('/admin?hata=eposta');
  let slug = slugify(String(fd.get('slug') || name));
  for (let i = 2; get('SELECT id FROM firms WHERE slug = ?', slug); i++) slug = `${slugify(name)}-${i}`;
  const firmId = run('INSERT INTO firms (slug, name, plan) VALUES (?, ?, ?)', slug, name, plan).id;
  run("INSERT INTO users (firm_id, email, name, password_hash, role) VALUES (?, ?, ?, ?, 'owner')", firmId, email, String(fd.get('owner') || name), hashPassword(password));
  redirect('/admin?kaydedildi=1');
}

export async function updateFirm(firmId: number, fd: FormData) {
  await requireSuperAdmin();
  const plan = PLANS[String(fd.get('plan'))] ? String(fd.get('plan')) : 'baslangic';
  run('UPDATE firms SET plan = ?, active = ? WHERE id = ?', plan, fd.get('active') ? 1 : 0, firmId);
  redirect('/admin?kaydedildi=1');
}

export async function impersonate(firmId: number) {
  await requireSuperAdmin();
  const jar = await cookies();
  jar.set('p360_impersonate', String(firmId), { httpOnly: true, sameSite: 'lax', path: '/' });
  redirect('/panel');
}

export async function stopImpersonate() {
  const jar = await cookies();
  jar.delete('p360_impersonate');
  redirect('/admin');
}
