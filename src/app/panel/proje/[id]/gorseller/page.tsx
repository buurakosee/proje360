import { requireProject } from '@/lib/auth';
import { all, mediaUrl, type Media } from '@/lib/db';
import { deleteMedia, setHero, updateMedia, uploadMedia } from '../../../actions';

export default async function Images({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { project } = await requireProject(Number(id));
  const media = all<Media>('SELECT * FROM media WHERE project_id = ? ORDER BY kind, sort, id', project.id);
  const images = media.filter((m) => m.kind === 'image');
  const plans = media.filter((m) => m.kind === 'plan');
  const sitePlans = media.filter((m) => m.kind === 'siteplan');
  const upload = uploadMedia.bind(null, project.id);

  const Grid = ({ items }: { items: Media[] }) => (
    <div className="thumbs">
      {items.map((m) => (
        <div className="thumb" key={m.id}>
          <a href={mediaUrl(m.file)} target="_blank">
            <img src={mediaUrl(m.file)} alt={m.title} loading="lazy" style={m.kind === 'plan' ? { objectFit: 'contain', background: '#faf8f4' } : {}} />
          </a>
          <div className="b">
            <form action={updateMedia.bind(null, project.id, m.id)} style={{ display: 'grid', gap: 6 }}>
              <input className="input" name="title" defaultValue={m.title} placeholder="Başlık" style={{ padding: '5px 8px' }} />
              <div className="row" style={{ flexWrap: 'nowrap' }}>
                <input className="input" name="sort" defaultValue={m.sort} type="number" title="Sıra" style={{ padding: '5px 8px', width: 64 }} />
                <button className="btn sm">Kaydet</button>
              </div>
            </form>
            <div className="row">
              {m.kind === 'image' &&
                (project.hero_media_id === m.id ? (
                  <span className="badge" style={{ background: '#fbf1dc', color: '#7a5a1d' }}>Ana görsel</span>
                ) : (
                  <form action={setHero.bind(null, project.id, m.id)}>
                    <button className="btn sm">Ana görsel yap</button>
                  </form>
                ))}
              <form action={deleteMedia.bind(null, project.id, m.id)}>
                <button className="btn sm danger">Sil</button>
              </form>
            </div>
          </div>
        </div>
      ))}
    </div>
  );

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      <div className="card">
        <h2>Görsel yükle</h2>
        <p className="muted small">
          Drone fotoğrafı, render, iç mekân, kat planı ve vaziyet planı yükleyin (360° fotoğraflar için 360° Tur sekmesini kullanın). Ana görsel, sayfanın açılışında ve videoların ilk sahnesinde kullanılır; blok işaretleri de bu görselin üzerine konur. En iyi sonuç için 1920 piksel genişliğinde yatay görseller kullanın.
        </p>
        <form action={upload} className="row">
          <input type="file" name="files" accept="image/jpeg,image/png,image/webp" multiple required className="input" style={{ maxWidth: 380 }} />
          <select name="kind" className="input" style={{ maxWidth: 200 }}>
            <option value="image">Proje görseli</option>
            <option value="plan">Kat planı</option>
            <option value="siteplan">Vaziyet / yerleşim planı</option>
          </select>
          <button className="btn primary">Yükle</button>
        </form>
      </div>
      <div className="card">
        <h2>Proje görselleri ({images.length})</h2>
        {images.length ? <Grid items={images} /> : <p className="muted">Henüz görsel yok.</p>}
      </div>
      <div className="card">
        <h2>Vaziyet planı</h2>
        <p className="muted small">Sitenin üstten görünüşü. Villa projelerinde alıcı bu plandaki villalara tıklar; işaretleri Yerleşim sekmesinden koyarsınız. Yeni yüklenen plan eskisinin yerine geçer.</p>
        {sitePlans.length ? <Grid items={sitePlans} /> : <p className="muted">Henüz vaziyet planı yok.</p>}
      </div>
      <div className="card">
        <h2>Kat planları ({plans.length})</h2>
        <p className="muted small">Kat planlarını Daireler sekmesinden her daireye bağlayabilirsiniz.</p>
        {plans.length ? <Grid items={plans} /> : <p className="muted">Henüz kat planı yok.</p>}
      </div>
    </div>
  );
}
