import { NextResponse } from 'next/server';
import { scoreLead } from '@/lib/ai';
import { get, run, type Project } from '@/lib/db';

export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const projectId = Number(b?.projectId);
  const project = get<Project>('SELECT * FROM projects WHERE id = ? AND published = 1', projectId);
  if (!project) return NextResponse.json({ error: 'Proje bulunamadı' }, { status: 404 });
  const name = String(b?.name || '').trim().slice(0, 120);
  const phone = String(b?.phone || '').trim().slice(0, 40);
  const email = String(b?.email || '').trim().slice(0, 160);
  const message = String(b?.message || '').trim().slice(0, 2000);
  const kvkk = b?.kvkk ? 1 : 0;
  if (!name || (!phone && !email)) return NextResponse.json({ error: 'Ad ve telefon (veya e-posta) gerekli.' }, { status: 400 });
  if (!kvkk) return NextResponse.json({ error: 'Devam etmek için aydınlatma metnini onaylayın.' }, { status: 400 });
  const unitId = Number(b?.unitId) || null;
  const unit = unitId ? get<{ id: number }>('SELECT id FROM units WHERE id = ? AND project_id = ?', unitId, projectId) : undefined;
  const source = ['form', 'asistan', 'whatsapp', 'instagram', 'google'].includes(String(b?.source)) ? String(b?.source) : 'form';
  run(
    'INSERT INTO leads (project_id, unit_id, name, phone, email, message, source, score, kvkk) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
    projectId, unit?.id ?? null, name, phone, email, message, source, scoreLead(message, phone, unit?.id ?? null), kvkk,
  );
  return NextResponse.json({ ok: true });
}
