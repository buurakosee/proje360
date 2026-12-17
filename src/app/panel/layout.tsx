import Link from 'next/link';
import { NavLink } from '@/components/NavLink';
import { requireFirmUser } from '@/lib/auth';
import { all, PLANS } from '@/lib/db';
import { logout } from '../actions';
import { stopImpersonate } from '../admin/actions';

export const dynamic = 'force-dynamic';

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const { user, firm } = await requireFirmUser();
  const projects = all<{ id: number; name: string }>('SELECT id, name FROM projects WHERE firm_id = ? ORDER BY id', firm.id);
  const newLeads = all<{ n: number }>("SELECT COUNT(*) AS n FROM leads l JOIN projects p ON p.id = l.project_id WHERE p.firm_id = ? AND l.status = 'yeni'", firm.id)[0]?.n ?? 0;
  return (
    <div className="panel">
      <aside className="side">
        <Link href="/panel" className="brand">
          proje<b>360</b>
        </Link>
        <div style={{ padding: '0 12px 12px', fontSize: 13 }}>
          <div style={{ color: '#fff', fontWeight: 600 }}>{firm.name}</div>
          <div style={{ color: '#8fa8a0' }}>{PLANS[firm.plan]?.name ?? firm.plan} paket</div>
        </div>
        <NavLink href="/panel" exact>
          Genel bakış
        </NavLink>
        <NavLink href="/panel/talepler">
          Talepler {newLeads > 0 && <span className="badge" style={{ marginLeft: 'auto', background: 'var(--gold)', color: '#1b2421' }}>{newLeads}</span>}
        </NavLink>
        <NavLink href="/panel/ayarlar">Firma ayarları</NavLink>
        <div className="sep">Projeler</div>
        {projects.map((p) => (
          <NavLink key={p.id} href={`/panel/proje/${p.id}`}>
            {p.name}
          </NavLink>
        ))}
        <Link href="/panel#yeni-proje" className="nav" style={{ color: 'var(--gold)' }}>
          + Yeni proje
        </Link>
        <div className="foot">
          {user.role === 'superadmin' ? (
            <form action={stopImpersonate}>
              <div style={{ marginBottom: 6 }}>Firma adına görüntülüyorsunuz</div>
              <button className="btn sm gold">Yönetime dön</button>
            </form>
          ) : (
            <form action={logout}>
              <div style={{ marginBottom: 6 }}>{user.email}</div>
              <button className="btn sm ghost" style={{ color: '#cfdcd6', borderColor: '#ffffff33' }}>
                Çıkış yap
              </button>
            </form>
          )}
        </div>
      </aside>
      <main className="main">{children}</main>
    </div>
  );
}
