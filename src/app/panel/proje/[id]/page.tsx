import { requireProject } from '@/lib/auth';
import { aiEnabled } from '@/lib/ai';
import { PLANS, PROJECT_TYPES } from '@/lib/db';
import { saveProject } from '../../actions';
import AiWriter from './AiWriter';

export default async function General({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ kaydedildi?: string }> }) {
  const { id } = await params;
  const { kaydedildi } = await searchParams;
  const { project: p, firm } = await requireProject(Number(id));
  const save = saveProject.bind(null, p.id);
  return (
    <div className="grid2" style={{ gridTemplateColumns: '1.4fr 1fr', alignItems: 'start' }}>
      <form action={save} className="card" style={{ display: 'grid', gap: 14 }}>
        {kaydedildi && <div className="notice ok">Kaydedildi.</div>}
        <h2>Proje bilgileri</h2>
        <label className="field">
          Proje adı
          <input className="input" name="name" defaultValue={p.name} required />
        </label>
        <label className="field">
          Proje türü <small>Villa projelerinde yerleşim planı ve villa bilgileri (arsa m², havuz) kullanılır.</small>
          <select className="input" name="type" defaultValue={p.type}>
            {Object.entries(PROJECT_TYPES).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          Slogan <small>Sayfanın en üstünde, proje adının altında görünür.</small>
          <input className="input" name="tagline" defaultValue={p.tagline} />
        </label>
        <label className="field">
          Tanıtım metni
          <textarea className="input" name="description" defaultValue={p.description} style={{ minHeight: 160 }} />
        </label>
        <div className="grid2">
          <label className="field">
            İl
            <input className="input" name="city" defaultValue={p.city} />
          </label>
          <label className="field">
            İlçe
            <input className="input" name="district" defaultValue={p.district} />
          </label>
        </div>
        <label className="field">
          Adres
          <input className="input" name="address" defaultValue={p.address} />
        </label>
        <div className="grid3">
          <label className="field">
            Ada / parsel
            <input className="input" name="parcel" defaultValue={p.parcel} />
          </label>
          <label className="field">
            Enlem <small>Haritada sağ tık → koordinat</small>
            <input className="input" name="lat" defaultValue={p.lat ?? ''} placeholder="40.7535" />
          </label>
          <label className="field">
            Boylam
            <input className="input" name="lng" defaultValue={p.lng ?? ''} placeholder="30.0225" />
          </label>
        </div>
        <div className="grid3">
          <label className="field">
            Teslim tarihi
            <input className="input" name="delivery" defaultValue={p.delivery} placeholder="Aralık 2027" />
          </label>
          <label className="field">
            Para birimi
            <select className="input" name="currency" defaultValue={p.currency}>
              <option value="TRY">TL</option>
              <option value="USD">USD</option>
              <option value="EUR">EUR</option>
            </select>
          </label>
          <label className="field">
            Fiyatlar
            <span className="row" style={{ fontWeight: 400, paddingTop: 8 }}>
              <input type="checkbox" name="show_prices" defaultChecked={!!p.show_prices} /> Sitede göster
            </span>
          </label>
        </div>
        <h2 style={{ marginTop: 8 }}>İletişim</h2>
        <div className="grid3">
          <label className="field">
            Telefon
            <input className="input" name="phone" defaultValue={p.phone} />
          </label>
          <label className="field">
            WhatsApp <small>Ülke koduyla: 905…</small>
            <input className="input" name="whatsapp" defaultValue={p.whatsapp} />
          </label>
          <label className="field">
            E-posta
            <input className="input" name="email" type="email" defaultValue={p.email} />
          </label>
        </div>
        <div>
          <button className="btn primary">Kaydet</button>
        </div>
      </form>
      <AiWriter projectId={p.id} enabled={aiEnabled()} planAllows={!!PLANS[firm.plan]?.ai} />
    </div>
  );
}
