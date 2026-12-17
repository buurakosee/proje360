import Link from 'next/link';
import { requireProject } from '@/lib/auth';
import { all, type Poi } from '@/lib/db';
import { addPoi, deletePoi } from '../../../actions';

export default async function Location({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { project: p } = await requireProject(Number(id));
  const pois = all<Poi>('SELECT * FROM pois WHERE project_id = ? ORDER BY distance_km', p.id);
  return (
    <div className="grid2" style={{ alignItems: 'start' }}>
      <div className="card">
        <h2>Harita</h2>
        {p.lat != null && p.lng != null ? (
          <iframe
            className="map"
            title="Harita"
            src={`https://www.openstreetmap.org/export/embed.html?bbox=${p.lng - 0.02}%2C${p.lat - 0.012}%2C${p.lng + 0.02}%2C${p.lat + 0.012}&layer=mapnik&marker=${p.lat}%2C${p.lng}`}
          />
        ) : (
          <div className="notice">
            Haritanın görünmesi için <Link href={`/panel/proje/${p.id}`}>Genel</Link> sekmesinde enlem ve boylam girin. Google Haritalar&apos;da parselin üzerine sağ tıklayınca koordinat görünür.
          </div>
        )}
      </div>
      <div className="card" style={{ display: 'grid', gap: 12 }}>
        <h2 style={{ margin: 0 }}>Yakın çevre</h2>
        <p className="muted small" style={{ margin: 0 }}>Okul, hastane, market, ulaşım gibi noktaları ve yaklaşık mesafelerini ekleyin.</p>
        <table className="t">
          <tbody>
            {pois.map((x) => (
              <tr key={x.id}>
                <td>
                  <b>{x.name}</b> <span className="muted small">· {x.category}</span>
                </td>
                <td>{String(x.distance_km).replace('.', ',')} km</td>
                <td>
                  <form action={deletePoi.bind(null, p.id, x.id)}>
                    <button className="btn sm danger">Sil</button>
                  </form>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <form action={addPoi.bind(null, p.id)} className="row" style={{ flexWrap: 'nowrap' }}>
          <input className="input" name="name" placeholder="Ad (Ortaokul)" required />
          <input className="input" name="category" placeholder="Tür (Eğitim)" style={{ width: 120 }} />
          <input className="input" name="distance_km" placeholder="km" style={{ width: 70 }} />
          <button className="btn primary">Ekle</button>
        </form>
      </div>
    </div>
  );
}
