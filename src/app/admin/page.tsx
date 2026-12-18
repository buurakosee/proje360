import Link from 'next/link';
import { requireSuperAdmin } from '@/lib/auth';
import { all, PLANS, type Firm } from '@/lib/db';
import { logout } from '../actions';
import { createFirm, impersonate, updateFirm } from './actions';

export const dynamic = 'force-dynamic';

const ERR: Record<string, string> = { eksik: 'Firma adı, e-posta ve en az 8 karakterli şifre gerekli.', eposta: 'Bu e-posta zaten kayıtlı.' };

export default async function Admin({ searchParams }: { searchParams: Promise<{ hata?: string; kaydedildi?: string }> }) {
  const me = await requireSuperAdmin();
  const { hata, kaydedildi } = await searchParams;
  const firms = all<Firm & { projects: number; units: number; leads: number; views: number; videos: number; owner: string | null }>(
    `SELECT f.*,
      (SELECT COUNT(*) FROM projects p WHERE p.firm_id = f.id) AS projects,
      (SELECT COUNT(*) FROM units u JOIN projects p ON p.id = u.project_id WHERE p.firm_id = f.id) AS units,
      (SELECT COUNT(*) FROM leads l JOIN projects p ON p.id = l.project_id WHERE p.firm_id = f.id) AS leads,
      (SELECT COALESCE(SUM(views), 0) FROM projects p WHERE p.firm_id = f.id) AS views,
      (SELECT COUNT(*) FROM videos v JOIN projects p ON p.id = v.project_id WHERE p.firm_id = f.id) AS videos,
      (SELECT email FROM users u WHERE u.firm_id = f.id AND u.role = 'owner' LIMIT 1) AS owner
     FROM firms f ORDER BY f.id DESC`,
  );
  const demos = all<{ id: number; name: string; company: string; phone: string; email: string; projects: string; message: string; created_at: string }>('SELECT * FROM demo_requests ORDER BY id DESC LIMIT 50');
  const active = firms.filter((f) => f.active);
  const mrr = active.reduce((a, f) => a + (PLANS[f.plan]?.monthlyUsd ?? 0), 0);
  return (
    <div className="panel">
      <aside className="side">
        <Link href="/admin" className="brand">
          proje<b>360</b>
        </Link>
        <div style={{ padding: '0 12px 12px', fontSize: 13, color: '#8fa8a0' }}>Süper yönetici</div>
        <a className="nav on" href="/admin">
          Firmalar
        </a>
        <a className="nav" href="/" target="_blank">
          Tanıtım sitesi
        </a>
        <div className="foot">
          <form action={logout}>
            <div style={{ marginBottom: 6 }}>{me.email}</div>
            <button className="btn sm ghost" style={{ color: '#cfdcd6', borderColor: '#ffffff33' }}>
              Çıkış yap
            </button>
          </form>
        </div>
      </aside>
      <main className="main">
        <header>
          <h1 className="serif">Firmalar</h1>
        </header>
        {kaydedildi && <div className="notice ok" style={{ marginBottom: 16 }}>Kaydedildi.</div>}
        {hata && <div className="notice" style={{ marginBottom: 16 }}>{ERR[hata]}</div>}
        <div className="grid4">
          <div className="card stat">
            <b>{active.length}</b>
            <span>Aktif firma</span>
          </div>
          <div className="card stat">
            <b>${mrr.toLocaleString('tr-TR')}</b>
            <span>Aylık tekrarlayan gelir (liste fiyatı)</span>
          </div>
          <div className="card stat">
            <b>{firms.reduce((a, f) => a + f.projects, 0)}</b>
            <span>Proje</span>
          </div>
          <div className="card stat">
            <b>{firms.reduce((a, f) => a + f.leads, 0)}</b>
            <span>Toplam talep</span>
          </div>
        </div>
        <div className="card" style={{ marginTop: 18, overflowX: 'auto' }}>
          <table className="t">
            <thead>
              <tr>
                <th>Firma</th>
                <th>Kullanım</th>
                <th>Paket ve durum</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {firms.map((f) => (
                <tr key={f.id}>
                  <td>
                    <b>{f.name}</b>
                    <div className="muted small">
                      {f.owner} · {f.slug}
                    </div>
                  </td>
                  <td className="small">
                    {f.projects} proje · {f.units} daire · {f.leads} talep · {f.views} ziyaret · {f.videos} video
                  </td>
                  <td>
                    <form action={updateFirm.bind(null, f.id)} className="row" style={{ flexWrap: 'nowrap' }}>
                      <select className="input" name="plan" defaultValue={f.plan} style={{ width: 130 }}>
                        {Object.entries(PLANS).map(([k, p]) => (
                          <option key={k} value={k}>
                            {p.name}
                          </option>
                        ))}
                      </select>
                      <label className="row small" style={{ gap: 4 }}>
                        <input type="checkbox" name="active" defaultChecked={!!f.active} /> Aktif
                      </label>
                      <button className="btn sm">Kaydet</button>
                    </form>
                  </td>
                  <td>
                    <form action={impersonate.bind(null, f.id)}>
                      <button className="btn sm primary">Panele gir</button>
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card" style={{ marginTop: 18 }}>
          <h2>Demo talepleri ({demos.length})</h2>
          <table className="t">
            <tbody>
              {demos.map((d) => (
                <tr key={d.id}>
                  <td>
                    <b>{d.name}</b>
                    <div className="muted small">{d.company}</div>
                  </td>
                  <td className="small">
                    {d.phone && <a href={`tel:${d.phone}`}>{d.phone}</a>} {d.email && <a href={`mailto:${d.email}`}>{d.email}</a>}
                  </td>
                  <td className="small">{d.projects}</td>
                  <td className="small" style={{ maxWidth: 360 }}>{d.message}</td>
                  <td className="muted small">{new Date(d.created_at + 'Z').toLocaleString('tr-TR')}</td>
                </tr>
              ))}
              {!demos.length && (
                <tr>
                  <td className="muted">Tanıtım sitesinden gelen demo talepleri burada görünecek.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <form action={createFirm} className="card" style={{ marginTop: 18, display: 'grid', gap: 12 }}>
          <h2 style={{ margin: 0 }}>Yeni firma</h2>
          <div className="grid3">
            <input className="input" name="name" placeholder="Firma adı" required />
            <input className="input" name="slug" placeholder="Kısa ad (isteğe bağlı)" />
            <select className="input" name="plan" defaultValue="baslangic">
              {Object.entries(PLANS).map(([k, p]) => (
                <option key={k} value={k}>
                  {p.name} · ${p.monthlyUsd}/ay
                </option>
              ))}
            </select>
            <input className="input" name="owner" placeholder="Yetkili adı" />
            <input className="input" name="email" type="email" placeholder="Yetkili e-postası" required />
            <input className="input" name="password" type="text" placeholder="Geçici şifre (en az 8)" required />
          </div>
          <div>
            <button className="btn primary">Firmayı oluştur</button>
          </div>
        </form>
      </main>
    </div>
  );
}
