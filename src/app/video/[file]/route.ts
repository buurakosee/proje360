import fs from 'node:fs';
import path from 'node:path';
import { currentUser } from '@/lib/auth';
import { get, VIDEO_DIR, type Project } from '@/lib/db';

/** Video indirme / izleme: yalnızca videonun firmasındaki kullanıcılar (veya süper yönetici). */
export async function GET(req: Request, ctx: { params: Promise<{ file: string }> }) {
  const { file } = await ctx.params;
  const user = await currentUser();
  if (!user) return new Response('Giriş gerekli', { status: 401 });
  const row = get<{ project_id: number }>('SELECT project_id FROM videos WHERE file = ?', file);
  const project = row ? get<Project>('SELECT * FROM projects WHERE id = ?', row.project_id) : undefined;
  if (!project || (user.role !== 'superadmin' && user.firm_id !== project.firm_id)) return new Response('Bulunamadı', { status: 404 });
  const full = path.join(VIDEO_DIR, path.basename(file));
  if (!fs.existsSync(full)) return new Response('Bulunamadı', { status: 404 });
  const size = fs.statSync(full).size;
  const download = new URL(req.url).searchParams.has('indir');
  const range = req.headers.get('range');
  const base: Record<string, string> = { 'content-type': 'video/mp4', 'accept-ranges': 'bytes', ...(download ? { 'content-disposition': `attachment; filename="${path.basename(file)}"` } : {}) };
  if (range) {
    const m = /bytes=(\d+)-(\d*)/.exec(range);
    const start = m ? Number(m[1]) : 0;
    const end = m && m[2] ? Math.min(Number(m[2]), size - 1) : size - 1;
    const buf = Buffer.alloc(end - start + 1);
    const fd = fs.openSync(full, 'r');
    fs.readSync(fd, buf, 0, buf.length, start);
    fs.closeSync(fd);
    return new Response(buf, { status: 206, headers: { ...base, 'content-range': `bytes ${start}-${end}/${size}`, 'content-length': String(buf.length) } });
  }
  return new Response(fs.readFileSync(full), { headers: { ...base, 'content-length': String(size) } });
}
