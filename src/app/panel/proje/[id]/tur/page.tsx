import PanoViewer from '@/components/PanoViewer';
import { requireProject } from '@/lib/auth';
import { all, mediaUrl, type Media, type Unit } from '@/lib/db';
import { thumbUrl } from '@/lib/thumbs';
import { deleteMedia, updateMedia, uploadMedia } from '../../../actions';

export default async function Tour({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { project } = await requireProject(Number(id));
  const panos = all<Media>("SELECT * FROM media WHERE project_id = ? AND kind = 'pano' ORDER BY sort, id", project.id);
  const units = all<Unit>('SELECT id, code FROM units WHERE project_id = ? ORDER BY id', project.id);
  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <div className="card">
        <h2>360° fotoğraf yükle</h2>
        <p className="muted small">
          360° kameranın (Insta360, Ricoh Theta vb.) dışa aktardığı 2:1 oranlı panoramik JPG dosyalarını yükleyin. Her fotoğraf turda bir sahne olur; sırayı ve başlıkları aşağıdan düzenleyin. Bir sahneyi bir {project.type === 'villa' ? 'villaya' : 'daireye'} bağlarsanız, o {project.type === 'villa' ? 'villanın' : 'dairenin'} penceresindeki &quot;360° turu gez&quot; düğmesi tura o sahneden başlar.
        </p>
        <form action={uploadMedia.bind(null, project.id)} className="row">
          <input type="hidden" name="kind" value="pano" />
          <input type="file" name="files" accept="image/jpeg,image/webp" multiple required className="input" style={{ maxWidth: 380 }} />
          <button className="btn primary">Yükle</button>
        </form>
      </div>
      {panos.length > 0 && (
        <div className="card">
          <h2>Önizleme</h2>
          <PanoViewer scenes={panos.map((m) => ({ id: m.id, url: mediaUrl(m.file), thumb: thumbUrl(m.file), title: m.title }))} height={480} />
        </div>
      )}
      <div className="card">
        <h2>Sahneler ({panos.length})</h2>
        <div className="thumbs">
          {panos.map((m) => (
            <div className="thumb" key={m.id}>
              <img src={thumbUrl(m.file)} alt={m.title} loading="lazy" />
              <div className="b">
                <form action={updateMedia.bind(null, project.id, m.id)} style={{ display: 'grid', gap: 6 }}>
                  <input className="input" name="title" defaultValue={m.title} placeholder="Oda adı" style={{ padding: '5px 8px' }} />
                  <select className="input" name="unit_id" defaultValue={m.unit_id ?? ''} style={{ padding: '5px 8px' }}>
                    <option value="">Tüm proje</option>
                    {units.map((u) => (
                      <option key={u.id} value={u.id}>
                        {u.code}
                      </option>
                    ))}
                  </select>
                  <div className="row" style={{ flexWrap: 'nowrap' }}>
                    <input className="input" name="sort" defaultValue={m.sort} type="number" title="Sıra" style={{ padding: '5px 8px', width: 64 }} />
                    <button className="btn sm">Kaydet</button>
                  </div>
                </form>
                <form action={deleteMedia.bind(null, project.id, m.id)}>
                  <button className="btn sm danger">Sil</button>
                </form>
              </div>
            </div>
          ))}
        </div>
        {!panos.length && <p className="muted">Henüz 360° fotoğraf yok.</p>}
      </div>
    </div>
  );
}
