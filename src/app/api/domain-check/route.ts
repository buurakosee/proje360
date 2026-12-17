import { get } from '@/lib/db';

/** Caddy "on-demand TLS" bu adrese sorar: yalnızca bize ait alan adlarına sertifika alınır. */
export async function GET(req: Request) {
  const domain = (new URL(req.url).searchParams.get('domain') || '').toLowerCase().replace(/^www\./, '');
  const base = (process.env.BASE_DOMAIN || 'proje360.com').toLowerCase();
  if (!domain) return new Response('no', { status: 400 });
  if (domain === base || domain.endsWith(`.${base}`)) return new Response('ok');
  const p = get<{ id: number }>('SELECT id FROM projects WHERE custom_domain = ?', domain);
  return p ? new Response('ok') : new Response('no', { status: 404 });
}
