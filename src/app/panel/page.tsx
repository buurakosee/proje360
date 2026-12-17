import Link from 'next/link';
import { requireFirmUser } from '@/lib/auth';
import { all, formatPrice, get, LEAD_STATUS_LABEL, PLANS, UNIT_STATUS, type Lead, type Project } from '@/lib/db';
import { createProject } from './actions';

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ hata?: string }> }) {
  const { firm } = await requireFirmUser();
  const { hata } = await searchParams;
  const projects = all<Project & { units: number; sold: number; opt: number; leads: number; stock: number; sales: number }>(
    `SELECT p.*,
      (SELECT COUNT(*) FROM units u WHERE u.project_id = p.id) AS units,
      (SELECT COUNT(*) FROM units u WHERE u.project_id = p.id AND u.status = 'satildi') AS sold,
      (SELECT COUNT(*) FROM units u WHERE u.project_id = p.id AND u.status = 'opsiyonlu') AS opt,
      (SELECT COUNT(*) FROM leads l WHERE l.project_id = p.id) AS leads,
      (SELECT COALESCE(SUM(price), 0) FROM units u WHERE u.project_id = p.id AND u.status != 'satildi') AS stock,
      (SELECT COALESCE(SUM(price), 0) FROM units u WHERE u.project_id = p.id AND u.status = 'satildi') AS sales
     FROM projects p WHERE p.firm_id = ? ORDER BY p.id`,
    firm.id,
  );
  const leads7 = get<{ n: number }>("SELECT COUNT(*) AS n FROM leads l JOIN projects p ON p.id = l.project_id WHERE p.firm_id = ? AND l.created_at > datetime('now', '-7 days')", firm.id)!.n;
  const recent = all<Lead & { project: string; unit: string | null }>(
    'SELECT l.*, p.name AS project, u.code AS unit FROM leads l JOIN projects p ON p.id = l.project_id LEFT JOIN units u ON u.id = l.unit_id WHERE p.firm_id = ? ORDER BY l.created_at DESC LIMIT 6',
    firm.id,
  );
  const top = all<{ code: string; views: number; rooms: string; project: string }>(
    'SELECT u.code, u.views, u.rooms, p.name AS project FROM units u JOIN projects p ON p.id = u.project_id WHERE p.firm_id = ? AND u.views > 0 ORDER BY u.views DESC LIMIT 5',
    firm.id,
  );
  const tot = projects.reduce((a, p) => ({ views: a.views + p.views, units: a.units + p.units, sold: a.sold + p.sold, leads: a.leads + p.leads }), { views: 0, units: 0, sold: 0, leads: 0 });
  const plan = PLANS[firm.plan] ?? PLANS.baslangic;

  return (
    <>
      <header>
        <div>
          <div className="muted small">Hoş geldiniz</div>
          <h1 className="serif">{firm.name}</h1>
        </div>
        {projects[0] && (
          <Link className="btn primary" href={`/panel/proje/${projects[0].id}/videolar`}>
            Video oluştur
          </Link>
        )}
      </header>
      {hata === 'paket' && <div className="notice" style={{ marginBottom: 16 }}>{plan.name} paketinde en fazla {plan.projects} proje açılabilir. Paket yükseltmek için bizimle iletişime geçin.</div>}

      <div className="grid4">
        <div className="card stat">
          <b>{tot.views.toLocaleString('tr-TR')}</b>
          <span>Proje sayfası ziyareti</span>
        </div>
        <div className="card stat">
          <b>{leads7}</b>
          <span>Son 7 günde gelen talep</span>
        </div>
        <div className="card stat">
          <b>
            {tot.sold}/{tot.units}
          </b>
          <span>Satılan daire</span>
        </div>
        <div className="card stat">
          <b>{tot.views ? ((tot.leads / tot.views) * 100).toFixed(1).replace('.', ',') : 0}%</b>
          <span>Ziyaretten talebe dönüşüm</span>
        </div>
      </div>

      <div className="grid2" style={{ marginTop: 18, alignItems: 'start' }}>
        <div className="card">
          <div className="spread">
            <h2>Son talepler</h2>
            <Link href="/panel/talepler" className="small">
              Tümü →
            </Link>
          </div>
          <table className="t">
            <tbody>
              {recent.map((l) => (
                <tr key={l.id}>
                  <td>
                    <b>{l.name}</b>
                    <div className="muted small">
                      {l.project}
                      {l.unit ? ` · ${l.unit}` : ''} · {l.source}
                    </div>
                  </td>
                  <td>
                    <span className="badge">{LEAD_STATUS_LABEL[l.status]}</span>
                  </td>
                  <td className="muted small">{new Date(l.created_at + 'Z').toLocaleDateString('tr-TR')}</td>
                </tr>
              ))}
              {!recent.length && (
                <tr>
                  <td className="muted">Henüz talep yok.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="card">
          <h2>En çok incelenen daireler</h2>
          <table className="t">
            <tbody>
              {top.map((u) => (
                <tr key={u.project + u.code}>
                  <td>
                    <b>{u.code}</b> <span className="muted small">{u.rooms} · {u.project}</span>
                  </td>
                  <td style={{ textAlign: 'right' }}>{u.views} görüntülenme</td>
                </tr>
              ))}
              {!top.length && (
                <tr>
                  <td className="muted">Ziyaretçiler daireleri inceledikçe burada görünecek.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      <h2 style={{ marginTop: 30 }}>Projeler</h2>
      <div className="grid2">
        {projects.map((p) => (
          <Link key={p.id} href={`/panel/proje/${p.id}`} className="card" style={{ textDecoration: 'none', display: 'grid', gap: 10 }}>
            <div className="spread">
              <b style={{ fontSize: 18 }}>{p.name}</b>
              <span className="badge" style={p.published ? { background: '#e4f3eb', color: '#22603f' } : {}}>
                {p.published ? 'Yayında' : 'Taslak'}
              </span>
            </div>
            <div className="muted small">
              {[p.district, p.city].filter(Boolean).join(', ') || 'Konum girilmedi'} · {p.units} daire · {p.leads} talep · {p.views} ziyaret
            </div>
            <div className="bar">
              <i style={{ width: `${p.units ? (p.sold / p.units) * 100 : 0}%`, background: UNIT_STATUS.satildi.color }} />
              <i style={{ width: `${p.units ? (p.opt / p.units) * 100 : 0}%`, background: UNIT_STATUS.opsiyonlu.color }} />
            </div>
            <div className="small spread">
              <span>Satış: {formatPrice(p.sales, p.currency)}</span>
              <span className="muted">Kalan stok: {formatPrice(p.stock, p.currency)}</span>
            </div>
          </Link>
        ))}
        <form action={createProject} className="card" id="yeni-proje" style={{ display: 'grid', gap: 10 }}>
          <b style={{ fontSize: 18 }}>Yeni proje</b>
          <input className="input" name="name" placeholder="Proje adı" required />
          <div className="grid2" style={{ gap: 10 }}>
            <input className="input" name="city" placeholder="İl" />
            <input className="input" name="district" placeholder="İlçe" />
          </div>
          <button className="btn primary">Proje oluştur</button>
          <span className="muted small">
            Paketiniz: {plan.name} · {projects.length}/{plan.projects >= 1000 ? '∞' : plan.projects} proje
          </span>
        </form>
      </div>
    </>
  );
}
