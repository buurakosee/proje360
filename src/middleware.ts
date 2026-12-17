import { NextResponse, type NextRequest } from 'next/server';

/**
 * Alan adı yönlendirme:
 *  - firma.proje360.com/            -> /p/firma-proje (alt alan adı = proje adresi)
 *  - firmanin-kendi-alani.com/      -> /d/firmanin-kendi-alani.com
 *  - proje360.com, localhost        -> normal uygulama (pazarlama sitesi, panel)
 */
export function middleware(req: NextRequest) {
  const host = (req.headers.get('host') || '').split(':')[0].toLowerCase();
  const base = (process.env.BASE_DOMAIN || 'proje360.com').toLowerCase();
  const { pathname } = req.nextUrl;
  if (pathname !== '/') return NextResponse.next();
  if (!host || host === base || host === `www.${base}` || host === 'localhost' || /^\d+\.\d+\.\d+\.\d+$/.test(host)) return NextResponse.next();
  const url = req.nextUrl.clone();
  if (host.endsWith(`.${base}`)) {
    const sub = host.slice(0, -(base.length + 1));
    if (sub === 'panel' || sub === 'app') return NextResponse.next();
    url.pathname = `/p/${sub}`;
  } else {
    url.pathname = `/d/${host}`;
  }
  return NextResponse.rewrite(url);
}

export const config = { matcher: ['/'] };
