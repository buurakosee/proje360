import { NextResponse } from 'next/server';
import { assistantReply, type ChatMsg } from '@/lib/ai';
import { get, PLANS, type Firm, type Project } from '@/lib/db';

const hits = new Map<string, { n: number; t: number }>();

export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0] || 'local';
  const now = Date.now();
  const h = hits.get(ip);
  if (h && now - h.t < 60_000 && h.n > 20) return NextResponse.json({ reply: 'Çok fazla mesaj gönderildi, lütfen bir dakika sonra tekrar deneyin.' });
  hits.set(ip, h && now - h.t < 60_000 ? { n: h.n + 1, t: h.t } : { n: 1, t: now });

  const body = (await req.json().catch(() => null)) as { projectId?: number; messages?: ChatMsg[] } | null;
  const project = body?.projectId ? get<Project>('SELECT * FROM projects WHERE id = ? AND published = 1', body.projectId) : undefined;
  if (!project) return NextResponse.json({ error: 'Proje bulunamadı' }, { status: 404 });
  const messages = (body?.messages || [])
    .filter((m) => (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string')
    .map((m) => ({ role: m.role, content: m.content.slice(0, 1000) }))
    .slice(-12);
  if (!messages.length || messages.at(-1)!.role !== 'user') return NextResponse.json({ error: 'Mesaj yok' }, { status: 400 });
  const firm = get<Firm>('SELECT * FROM firms WHERE id = ?', project.firm_id);
  const reply = await assistantReply(project, messages, !!(firm && PLANS[firm.plan]?.ai));
  return NextResponse.json({ reply });
}
