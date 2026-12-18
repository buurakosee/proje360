import { requireProject } from '@/lib/auth';
import { all, PLANS, type Unit, type Video } from '@/lib/db';
import { VIDEO_FORMATS, watermarkRequired } from '@/lib/video';
import { createVideo, deleteVideo, toggleVideoPublic } from '../../../actions';
import AutoRefresh from '@/components/AutoRefresh';

const STATUS: Record<string, string> = { kuyrukta: 'Sırada', hazirlaniyor: 'Hazırlanıyor…', hazir: 'Hazır', hata: 'Hata' };

export default async function Videos({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ hata?: string }> }) {
  const { id } = await params;
  const { hata } = await searchParams;
  const { project, firm } = await requireProject(Number(id));
  const videos = all<Video & { unit_code: string | null }>('SELECT v.*, u.code AS unit_code FROM videos v LEFT JOIN units u ON u.id = v.unit_id WHERE v.project_id = ? ORDER BY v.id DESC', project.id);
  const units = all<Unit>("SELECT * FROM units WHERE project_id = ? AND status != 'satildi' ORDER BY code", project.id);
  const plan = PLANS[firm.plan] ?? PLANS.baslangic;
  const villa = project.type === 'villa';
  const mustWatermark = watermarkRequired(firm);
  const busy = videos.some((v) => v.status === 'kuyrukta' || v.status === 'hazirlaniyor');

  return (
    <div style={{ display: 'grid', gap: 18 }}>
      {busy && <AutoRefresh ms={3000} />}
      {hata === 'paket' && <div className="notice">Daire videoları Pro ve Kurumsal paketlerde.</div>}
      {hata === 'sira' && <div className="notice">Aynı anda en fazla 3 video hazırlanabilir. Biraz bekleyip tekrar deneyin.</div>}
      <form action={createVideo.bind(null, project.id)} className="card" style={{ display: 'grid', gap: 14 }}>
        <h2 style={{ margin: 0 }}>Yeni tanıtım videosu</h2>
        <p className="muted small" style={{ margin: 0 }}>
          Proje görsellerinden yavaş kaydırma efektli, yazılı ve kapanış kartlı bir video hazırlanır (yaklaşık 20–30 saniye). Hazırlanması görsel sayısına göre 20–60 saniye sürer.
        </p>
        <div className="grid3">
          <label className="field">
            Format
            <select className="input" name="format">
              {Object.entries(VIDEO_FORMATS).map(([k, f]) => (
                <option key={k} value={k}>
                  {f.label} · {f.hint}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            İçerik
            <select className="input" name="unit_id" disabled={!plan.unitVideos}>
              <option value="">Proje tanıtımı</option>
              {units.map((u) => (
                <option key={u.id} value={u.id}>
                  {villa ? u.code : `Daire ${u.code}`} · {u.rooms}
                </option>
              ))}
            </select>
            {!plan.unitVideos && <small>{villa ? 'Villa' : 'Daire'} videoları Pro pakette.</small>}
          </label>
          <label className="field">
            Filigran
            <span className="row" style={{ fontWeight: 400, paddingTop: 8 }}>
              <input type="checkbox" name="no_watermark" disabled={mustWatermark} /> proje360 yazısını kaldır
            </span>
            {mustWatermark && <small>Filigransız video Kurumsal pakette.</small>}
          </label>
        </div>
        <div>
          <button className="btn primary">Videoyu oluştur</button>
        </div>
      </form>

      <div className="thumbs" style={{ gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))' }}>
        {videos.map((v) => (
          <div className="thumb" key={v.id}>
            {v.status === 'hazir' && v.file ? (
              <video className="preview" src={`/video/${v.file}`} controls preload="metadata" style={{ aspectRatio: v.format === 'dikey' ? '9/16' : v.format === 'kare' ? '1/1' : '16/9', maxHeight: 420, borderRadius: 0 }} />
            ) : (
              <div style={{ aspectRatio: '16/9', display: 'grid', placeItems: 'center', background: '#12302b', color: '#fff' }}>{STATUS[v.status]}</div>
            )}
            <div className="b">
              <div className="spread">
                <b>{v.unit_code ? (villa ? v.unit_code : `Daire ${v.unit_code}`) : 'Proje tanıtımı'}</b>
                <span className="badge">{VIDEO_FORMATS[v.format]?.hint}</span>
              </div>
              <span className="muted small">
                {STATUS[v.status]} · {new Date(v.created_at + 'Z').toLocaleString('tr-TR')}
              </span>
              {v.error && <span className="notice small">{v.error.slice(0, 200)}</span>}
              <div className="row">
                {v.status === 'hazir' && v.file && (
                  <a className="btn sm primary" href={`/video/${v.file}?indir=1`}>
                    İndir (MP4)
                  </a>
                )}
                {v.status === 'hazir' && (
                  <form action={toggleVideoPublic.bind(null, project.id, v.id)}>
                    <button className={`btn sm ${v.public ? 'gold' : ''}`}>{v.public ? 'Sitede yayında ✓' : 'Sitede yayınla'}</button>
                  </form>
                )}
                <form action={deleteVideo.bind(null, project.id, v.id)}>
                  <button className="btn sm danger">Sil</button>
                </form>
              </div>
            </div>
          </div>
        ))}
        {!videos.length && <p className="muted">Henüz video yok.</p>}
      </div>
    </div>
  );
}
