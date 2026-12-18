import fs from 'node:fs';
import path from 'node:path';
import { get, VIDEO_DIR } from '@/lib/db';

/** Firmanın "sitede yayınla" dediği videolar herkese açık izlenir. */
export async function GET(req: Request, ctx: { params: Promise<{ file: string }> }) {
  const { file } = await ctx.params;
  const row = get<{ id: number }>("SELECT v.id FROM videos v JOIN projects p ON p.id = v.project_id WHERE v.file = ? AND v.public = 1 AND p.published = 1", file);
  const full = path.join(VIDEO_DIR, path.basename(file));
  if (!row || !fs.existsSync(full)) return new Response('Bulunamadı', { status: 404 });
  const size = fs.statSync(full).size;
  const range = req.headers.get('range');
  const base = { 'content-type': 'video/mp4', 'accept-ranges': 'bytes', 'cache-control': 'public, max-age=3600' };
  if (range) {
    const m = /bytes=(\d+)-(\d*)/.exec(range);
    const start = m ? Number(m[1]) : 0;
    const end = m && m[2] ? Math.min(Number(m[2]), size - 1) : Math.min(start + 4 * 1024 * 1024, size - 1);
    const buf = Buffer.alloc(end - start + 1);
    const fd = fs.openSync(full, 'r');
    fs.readSync(fd, buf, 0, buf.length, start);
    fs.closeSync(fd);
    return new Response(buf, { status: 206, headers: { ...base, 'content-range': `bytes ${start}-${end}/${size}`, 'content-length': String(buf.length) } });
  }
  return new Response(fs.readFileSync(full), { headers: { ...base, 'content-length': String(size) } });
}
