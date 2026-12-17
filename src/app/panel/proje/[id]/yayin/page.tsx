import { requireProject } from '@/lib/auth';
import ConfirmButton from '@/components/ConfirmButton';
import { deleteProject, publishProject } from '../../../actions';

export default async function Publish({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ kaydedildi?: string; hata?: string }> }) {
  const { id } = await params;
  const { kaydedildi, hata } = await searchParams;
  const { project: p } = await requireProject(Number(id));
  const base = process.env.BASE_DOMAIN || 'proje360.com';
  const ip = process.env.SERVER_IP || 'sunucu IP adresi';
  return (
    <div className="grid2" style={{ alignItems: 'start' }}>
      <form action={publishProject.bind(null, p.id)} className="card" style={{ display: 'grid', gap: 14 }}>
        {kaydedildi && <div className="notice ok">Kaydedildi.</div>}
        {hata === 'adres' && <div className="notice">Bu adres başka bir projede kullanılıyor.</div>}
        {hata === 'alan' && <div className="notice">Bu alan adı başka bir projeye bağlı.</div>}
        <h2 style={{ margin: 0 }}>Yayın</h2>
        <label className="row" style={{ fontWeight: 600 }}>
          <input type="checkbox" name="published" defaultChecked={!!p.published} /> Proje sayfası yayında
        </label>
        <label className="field">
          Proje adresi
          <div className="row" style={{ flexWrap: 'nowrap' }}>
            <input className="input" name="slug" defaultValue={p.slug} />
            <span className="muted">.{base}</span>
          </div>
          <small>
            Sayfa adresi: https://{p.slug}.{base}
          </small>
        </label>
        <label className="field">
          Kendi alan adınız (isteğe bağlı)
          <input className="input" name="custom_domain" defaultValue={p.custom_domain ?? ''} placeholder="ornekproje.com" />
        </label>
        <div>
          <button className="btn primary">Kaydet</button>
        </div>
      </form>
      <div style={{ display: 'grid', gap: 18 }}>
        <div className="card">
          <h2>Kendi alan adınızı bağlama</h2>
          <ol className="small" style={{ paddingLeft: 18, display: 'grid', gap: 6 }}>
            <li>Alan adınızı aldığınız firmanın panelinde DNS ayarlarına girin.</li>
            <li>
              <b>A kaydı</b> ekleyin: ad <code>@</code>, değer <code>{ip}</code>. İsterseniz <code>www</code> için de aynı kaydı ekleyin.
            </li>
            <li>Alan adını soldaki kutuya yazıp kaydedin. DNS yayılması birkaç dakika ile birkaç saat sürebilir.</li>
            <li>SSL (https) sertifikası ilk ziyarette otomatik oluşturulur.</li>
          </ol>
        </div>
        <form action={deleteProject.bind(null, p.id)} className="card">
          <h2>Projeyi sil</h2>
          <p className="muted small">Proje, daireleri, talepleri ve videolarıyla birlikte kalıcı olarak silinir.</p>
          <ConfirmButton message="Proje ve tüm verileri kalıcı olarak silinecek. Emin misiniz?">Projeyi sil</ConfirmButton>
        </form>
      </div>
    </div>
  );
}
