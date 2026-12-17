import { NextResponse } from 'next/server';
import { run } from '@/lib/db';

export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as { unitId?: number } | null;
  if (b?.unitId) run('UPDATE units SET views = views + 1 WHERE id = ?', Number(b.unitId));
  return NextResponse.json({ ok: true });
}
