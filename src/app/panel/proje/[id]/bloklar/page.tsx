import { requireProject } from '@/lib/auth';
import { all, get, mediaUrl, type Block, type Media, type Unit } from '@/lib/db';
import { addBlock, deleteBlock, updateBlock } from '../../../actions';
import PinEditor from './PinEditor';
import ShapeEditor from './ShapeEditor';

export default async function Blocks({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { project } = await requireProject(Number(id));
  const blocks = all<Block & { units: number }>('SELECT b.*, (SELECT COUNT(*) FROM units u WHERE u.block_id = b.id) AS units FROM blocks b WHERE b.project_id = ? ORDER BY b.name', project.id);
  const hero = project.hero_media_id ? get<Media>('SELECT * FROM media WHERE id = ?', project.hero_media_id) : undefined;
  if (project.type === 'villa') {
    const site = get<Media>("SELECT * FROM media WHERE project_id = ? AND kind = 'siteplan' LIMIT 1", project.id);
    const units = all<Unit>('SELECT * FROM units WHERE project_id = ? ORDER BY id', project.id);
    return (
      <div className="card">
        <h2>Villaları yerleşim planında işaretleyin</h2>
        <p className="muted small">Bir villa seçin, sonra vaziyet planında o villanın üzerine tıklayın. Alıcı bu işarete tıklayınca villanın bilgileri açılır. Villaları Villalar sekmesinden eklersiniz.</p>
        {site ? (
          <PinEditor mode="unit" projectId={project.id} image={mediaUrl(site.file)} blocks={units.map((u) => ({ id: u.id, name: u.code, x: u.pin_x, y: u.pin_y }))} />
        ) : (
          <div className="notice">Önce Görseller sekmesinden bir vaziyet planı yükleyin (sitenin üstten görünüşü).</div>
        )}
        {site && (
          <>
            <h2 style={{ marginTop: 26 }}>Villa parsel sınırları</h2>
            <p className="muted small">Alıcı parselin üzerine gelince villa renklenir ve bilgisi görünür.</p>
            <ShapeEditor projectId={project.id} image={mediaUrl(site.file)} units={units.map((u) => ({ id: u.id, code: u.code, shape: parseShape(u.shape) }))} />
          </>
        )}
      </div>
    );
  }
  const allUnits = all<Unit>('SELECT * FROM units WHERE project_id = ? ORDER BY block_id, floor, id', project.id);
  return (
    <div style={{ display: 'grid', gap: 18 }}>
    <div className="grid2" style={{ gridTemplateColumns: '1.6fr 1fr', alignItems: 'start' }}>
      <div className="card">
        <h2>Blokları görsel üzerinde işaretleyin</h2>
        <p className="muted small">Sağdan bir blok seçin, sonra ana görselde bloğun çatısına tıklayın. Alıcı bu işarete tıklayınca o bloğun dairelerini görür.</p>
        {hero ? (
          <PinEditor projectId={project.id} image={mediaUrl(hero.file)} blocks={blocks.map((b) => ({ id: b.id, name: b.name, x: b.pin_x, y: b.pin_y }))} />
        ) : (
          <div className="notice">Önce Görseller sekmesinden bir ana görsel yükleyin.</div>
        )}
      </div>
      <div className="card" style={{ display: 'grid', gap: 12 }}>
        <h2 style={{ margin: 0 }}>Bloklar</h2>
        <table className="t">
          <thead>
            <tr>
              <th>Ad</th>
              <th>Kat</th>
              <th>Daire</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {blocks.map((b) => (
              <tr key={b.id}>
                <td colSpan={2}>
                  <form action={updateBlock.bind(null, project.id, b.id)} className="row" style={{ flexWrap: 'nowrap' }}>
                    <input className="input" name="name" defaultValue={b.name} />
                    <input className="input" name="floors" defaultValue={b.floors} type="number" style={{ width: 70 }} />
                    <button className="btn sm">Kaydet</button>
                  </form>
                </td>
                <td>{b.units}</td>
                <td>
                  <form action={deleteBlock.bind(null, project.id, b.id)}>
                    <button className="btn sm danger" title="Blok silinir, daireler bloksuz kalır">
                      Sil
                    </button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <form action={addBlock.bind(null, project.id)} className="row" style={{ flexWrap: 'nowrap' }}>
          <input className="input" name="name" placeholder="Örn. D Blok" required />
          <input className="input" name="floors" placeholder="Kat" type="number" style={{ width: 80 }} />
          <button className="btn primary">Ekle</button>
        </form>
      </div>
    </div>
    {hero && (
      <div className="card">
        <h2>Daire sınırları (cephe çizgileri)</h2>
        <p className="muted small">Ana görselde her dairenin cephedeki sınırını çizin. Alıcı fotoğrafta dairenin üzerine gelince daire renklenir, bilgisi görünür; tıklayınca daire açılır.</p>
        <ShapeEditor projectId={project.id} image={mediaUrl(hero.file)} units={allUnits.map((u) => ({ id: u.id, code: u.code, shape: parseShape(u.shape) }))} />
      </div>
    )}
    </div>
  );
}

function parseShape(s: string): [number, number][] | null {
  try {
    const a = JSON.parse(s);
    return Array.isArray(a) && a.length >= 3 ? a : null;
  } catch {
    return null;
  }
}
