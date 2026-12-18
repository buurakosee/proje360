import { NextResponse } from 'next/server';
import { run } from '@/lib/db';

export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const v = (k: string, n = 200) => String(b?.[k] ?? '').trim().slice(0, n);
  if (!v('name') || (!v('phone') && !v('email'))) return NextResponse.json({ error: 'Ad ve telefon ya da e-posta gerekli.' }, { status: 400 });
  if (!b?.kvkk) return NextResponse.json({ error: 'Devam etmek için aydınlatma metnini onaylayın.' }, { status: 400 });
  run('INSERT INTO demo_requests (name, company, phone, email, projects, message) VALUES (?, ?, ?, ?, ?, ?)', v('name', 120), v('company', 160), v('phone', 40), v('email', 160), v('projects', 60), v('message', 2000));
  return NextResponse.json({ ok: true });
}
