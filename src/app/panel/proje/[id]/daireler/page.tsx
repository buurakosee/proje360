import { requireProject } from '@/lib/auth';
import { all, formatPrice, PLANS, UNIT_STATUS, type Block, type Media, type Unit } from '@/lib/db';
import { addUnit, bulkPrice, deleteUnit, updateUnit } from '../../../actions';
import ImportBox from './ImportBox';

export default async function Units({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ blok?: string; hata?: string }> }) {
  const { id } = await params;
  const { blok, hata } = await searchParams;
  const { project, firm } = await requireProject(Number(id));
  const blocks = all<Block>('SELECT * FROM blocks WHERE project_id = ? ORDER BY name', project.id);
  const plans = all<Media>("SELECT * FROM media WHERE project_id = ? AND kind = 'plan' ORDER BY title", project.id);
  const units = all<Unit>(`SELECT * FROM units WHERE project_id = ? ${blok ? 'AND block_id = ?' : ''} ORDER BY block_id, floor, id`, ...(blok ? [project.id, Number(blok)] : [project.id]));
  const allUnits = all<Unit>('SELECT status, price FROM units WHERE project_id = ?', project.id);
  const sum = (s: string) => allUnits.filter((u) => u.status === s);
  const plan = PLANS[firm.plan] ?? PLANS.baslangic;
  const villa = project.type === 'villa';
  const base = `/panel/proje/${project.id}/daireler`;

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      {hata === 'paket' && <div className="notice">{plan.name} paketinde proje başına en fazla {plan.units} daire eklenebilir.</div>}
      <div className="grid4">
        {Object.entries(UNIT_STATUS).map(([k, s]) => (
          <div className="card stat" key={k}>
            <b style={{ color: s.color }}>{sum(k).length}</b>
            <span>
              {s.label} · {formatPrice(sum(k).reduce((a, u) => a + u.price, 0), project.currency)}
            </span>
          </div>
        ))}
        <form action={bulkPrice.bind(null, project.id)} className="card" style={{ display: 'grid', gap: 8 }}>
          <b className="small">Toplu fiyat güncelle</b>
          <div className="row" style={{ flexWrap: 'nowrap' }}>
            <input className="input" name="pct" placeholder="% örn. 5 veya -3" />
            <button className="btn sm">Uygula</button>
          </div>
          <span className="muted" style={{ fontSize: 12 }}>Satılmamış dairelere uygulanır.</span>
        </form>
      </div>

      <div className="card" style={{ overflowX: 'auto' }}>
        <div className="spread" style={{ marginBottom: 8 }}>
          <h2 style={{ margin: 0 }}>{villa ? 'Villalar' : 'Daireler'} ({units.length})</h2>
          <div className="row">
            <a className={`btn sm ${!blok ? 'primary' : ''}`} href={base}>
              Tümü
            </a>
            {blocks.map((b) => (
              <a key={b.id} className={`btn sm ${blok === String(b.id) ? 'primary' : ''}`} href={`${base}?blok=${b.id}`}>
                {b.name}
              </a>
            ))}
          </div>
        </div>
        <table className="t">
          <thead>
            <tr>
              <th>Kod</th>
              <th>Blok</th>
              <th>Kat</th>
              <th>Oda</th>
              <th>Brüt m²</th>
              <th>Net m²</th>
              <th>Cephe</th>
              {villa && <th>Arsa m²</th>}
              {villa && <th>Kat</th>}
              {villa && <th>Havuz</th>}
              <th>Fiyat ({project.currency})</th>
              <th>Durum</th>
              <th>Plan</th>
              <th>İzlenme</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {units.map((u) => {
              const f = `u${u.id}`;
              return (
                <tr key={u.id}>
                  <td>
                    <form id={f} action={updateUnit.bind(null, project.id, u.id)} />
                    <input form={f} className="input" name="code" defaultValue={u.code} style={{ width: 64 }} />
                  </td>
                  <td>
                    <select form={f} className="input" name="block_id" defaultValue={u.block_id ?? ''} style={{ minWidth: 92 }}>
                      <option value="">—</option>
                      {blocks.map((b) => (
                        <option key={b.id} value={b.id}>
                          {b.name}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <input form={f} className="input" name="floor" type="number" defaultValue={u.floor} style={{ width: 56 }} />
                  </td>
                  <td>
                    <input form={f} className="input" name="rooms" defaultValue={u.rooms} style={{ width: 58 }} />
                  </td>
                  <td>
                    <input form={f} className="input" name="gross_m2" defaultValue={u.gross_m2} style={{ width: 64 }} />
                  </td>
                  <td>
                    <input form={f} className="input" name="net_m2" defaultValue={u.net_m2} style={{ width: 64 }} />
                  </td>
                  <td>
                    <input form={f} className="input" name="facade" defaultValue={u.facade} style={{ width: 100 }} />
                  </td>
                  {villa && (
                    <td>
                      <input form={f} className="input" name="land_m2" defaultValue={u.land_m2} style={{ width: 70 }} />
                    </td>
                  )}
                  {villa && (
                    <td>
                      <input form={f} className="input" name="storeys" type="number" defaultValue={u.storeys} style={{ width: 56 }} />
                    </td>
                  )}
                  {villa && (
                    <td style={{ textAlign: 'center' }}>
                      <input form={f} type="checkbox" name="pool" defaultChecked={!!u.pool} />
                    </td>
                  )}
                  <td>
                    <input form={f} className="input" name="price" defaultValue={u.price} style={{ width: 110 }} />
                  </td>
                  <td>
                    <select form={f} className="input" name="status" defaultValue={u.status} style={{ color: UNIT_STATUS[u.status]?.color, fontWeight: 600, minWidth: 112 }}>
                      {Object.entries(UNIT_STATUS).map(([k, s]) => (
                        <option key={k} value={k}>
                          {s.label}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td>
                    <select form={f} className="input" name="plan_media_id" defaultValue={u.plan_media_id ?? ''} style={{ minWidth: 130 }}>
                      <option value="">—</option>
                      {plans.map((m) => (
                        <option key={m.id} value={m.id}>
                          {m.title || `Plan ${m.id}`}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="muted">{u.views}</td>
                  <td>
                    <div className="row" style={{ flexWrap: 'nowrap' }}>
                      <button form={f} className="btn sm">
                        Kaydet
                      </button>
                      <form action={deleteUnit.bind(null, project.id, u.id)}>
                        <button className="btn sm danger">Sil</button>
                      </form>
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <div className="grid2" style={{ alignItems: 'start' }}>
        <form action={addUnit.bind(null, project.id)} className="card" style={{ display: 'grid', gap: 10 }}>
          <h2 style={{ margin: 0 }}>{villa ? 'Villa ekle' : 'Daire ekle'}</h2>
          <div className="grid3" style={{ gap: 10 }}>
            <input className="input" name="code" placeholder={villa ? 'Ad (Villa 9)' : 'Kod (A12)'} required />
            <select className="input" name="block_id">
              <option value="">Blok</option>
              {blocks.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.name}
                </option>
              ))}
            </select>
            <input className="input" name="floor" type="number" placeholder="Kat" />
            <input className="input" name="rooms" placeholder="Oda (3+1)" />
            <input className="input" name="gross_m2" placeholder="Brüt m²" />
            <input className="input" name="net_m2" placeholder="Net m²" />
            <input className="input" name="facade" placeholder="Cephe" />
            <input className="input" name="price" placeholder="Fiyat" />
            <button className="btn primary">Ekle</button>
          </div>
        </form>
        <ImportBox projectId={project.id} />
      </div>
    </div>
  );
}
