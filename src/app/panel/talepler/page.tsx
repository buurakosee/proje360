import { requireFirmUser } from '@/lib/auth';
import { all, LEAD_STATUS, LEAD_STATUS_LABEL, type Lead } from '@/lib/db';
import LeadMove from './LeadMove';

const SCORE: Record<string, [string, string]> = { sicak: ['Sıcak', '#b64a4a'], ilik: ['Ilık', '#d79b2b'], soguk: ['Soğuk', '#5d7f93'] };

export default async function Leads({ searchParams }: { searchParams: Promise<{ proje?: string }> }) {
  const { firm } = await requireFirmUser();
  const { proje } = await searchParams;
  const projects = all<{ id: number; name: string }>('SELECT id, name FROM projects WHERE firm_id = ?', firm.id);
  const leads = all<Lead & { project: string; unit: string | null }>(
    `SELECT l.*, p.name AS project, u.code AS unit FROM leads l JOIN projects p ON p.id = l.project_id LEFT JOIN units u ON u.id = l.unit_id
     WHERE p.firm_id = ? ${proje ? 'AND p.id = ?' : ''} ORDER BY l.created_at DESC`,
    ...(proje ? [firm.id, Number(proje)] : [firm.id]),
  );
  const csv = 'data:text/csv;charset=utf-8,' + encodeURIComponent('\ufeffTarih;Ad;Telefon;E-posta;Proje;Daire;Kaynak;Durum;Mesaj\n' + leads.map((l) => [l.created_at, l.name, l.phone, l.email, l.project, l.unit ?? '', l.source, LEAD_STATUS_LABEL[l.status], l.message.replace(/\s+/g, ' ')].map((c) => `"${String(c).replace(/"/g, '""')}"`).join(';')).join('\n'));
  return (
    <>
      <header>
        <div>
          <div className="muted small">Satış hunisi</div>
          <h1 className="serif">Talepler</h1>
        </div>
        <div className="row">
          <a className={`btn sm ${!proje ? 'primary' : ''}`} href="/panel/talepler">
            Tüm projeler
          </a>
          {projects.map((p) => (
            <a key={p.id} className={`btn sm ${proje === String(p.id) ? 'primary' : ''}`} href={`/panel/talepler?proje=${p.id}`}>
              {p.name}
            </a>
          ))}
          <a className="btn sm" href={csv} download="talepler.csv">
            Excel&apos;e aktar
          </a>
        </div>
      </header>
      <div className="kanban">
        {LEAD_STATUS.map((s) => {
          const col = leads.filter((l) => l.status === s);
          return (
            <div className="kcol" key={s}>
              <h3>
                {LEAD_STATUS_LABEL[s]} <span>{col.length}</span>
              </h3>
              {col.map((l) => (
                <div className="kcard" key={l.id}>
                  <div className="spread">
                    <b>{l.name}</b>
                    {l.score && SCORE[l.score] && (
                      <span className="badge" style={{ background: SCORE[l.score][1] + '22', color: SCORE[l.score][1] }}>
                        {SCORE[l.score][0]}
                      </span>
                    )}
                  </div>
                  <div className="muted">
                    {l.project}
                    {l.unit ? ` · Daire ${l.unit}` : ''} · {l.source}
                  </div>
                  {l.message && <p style={{ margin: '6px 0' }}>{l.message}</p>}
                  <div className="row" style={{ gap: 6 }}>
                    {l.phone && (
                      <a className="btn sm" href={`tel:${l.phone.replace(/\s/g, '')}`}>
                        Ara
                      </a>
                    )}
                    {l.phone && (
                      <a className="btn sm" href={`https://wa.me/${l.phone.replace(/\D/g, '')}`} target="_blank">
                        WhatsApp
                      </a>
                    )}
                    <LeadMove id={l.id} status={l.status} />
                  </div>
                  <div className="muted" style={{ fontSize: 11, marginTop: 6 }}>
                    {new Date(l.created_at + 'Z').toLocaleString('tr-TR')}
                  </div>
                </div>
              ))}
            </div>
          );
        })}
      </div>
    </>
  );
}
