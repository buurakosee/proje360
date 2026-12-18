import Link from 'next/link';
import { PLANS } from '@/lib/db';

const features = [
  ['İnteraktif proje sayfası', 'Drone veya render görseli üzerinde bloklar; alıcı bloğa tıklar, uygun daireleri görür.'],
  ['Daire seçici', 'Blok, oda tipi ve satış durumuna göre filtre; kat planı, m², fiyat ve ödeme hesaplayıcı.'],
  ['Yapay zekâ satış asistanı', 'Alıcının sorularını proje verisiyle yanıtlar, uygun daireyi önerir, talebi kaydeder.'],
  ['Hazır video çıktıları', 'Tek tıkla yatay, dikey (Reels) ve kare tanıtım videosu; daire bazlı videolar.'],
  ['Talep yönetimi (CRM)', 'Form, WhatsApp ve asistandan gelen talepler tek ekranda; satış hunisi ve puanlama.'],
  ['Kod bilmeden yönetim', 'Görseller, daireler, fiyatlar, metinler ve alan adı panelden düzenlenir.'],
  ['Yapay zekâ ile içerik', 'Tanıtım metni, slogan, ilan ve Instagram metinleri saniyeler içinde hazır.'],
  ['Kendi alan adınız', 'firmaniz.proje360.com hazır gelir; dilerseniz kendi alan adınızı bağlarsınız.'],
  ['Kaynak kod seçeneği', 'Sistemi kendi sunucunuzda çalıştırmak isterseniz kaynak kod lisansı alabilirsiniz.'],
];

export default function Home() {
  return (
    <div style={{ background: 'var(--bg)' }}>
      <nav className="mk-nav">
        <Link href="/" className="logo360">
          proje<b>360</b>
        </Link>
        <div className="row">
          <a className="btn ghost" href="#fiyatlar">
            Fiyatlar
          </a>
          <Link className="btn" href="/p/zeytin-villalari">
            Demo proje
          </Link>
          <Link className="btn primary" href="/giris">
            Firma girişi
          </Link>
        </div>
      </nav>

      <section className="mk-hero">
        <div>
          <span className="badge" style={{ background: '#e4efe9', color: 'var(--brand)' }}>
            İnşaat ve emlak firmaları için
          </span>
          <h1 className="serif" style={{ marginTop: 16 }}>
            Konut projenizi ekranda gezdirin, daireyi ekranda satın.
          </h1>
          <p>
            İnteraktif proje sitesi, daire seçici, yapay zekâ satış asistanı, talep yönetimi ve hazır tanıtım videoları. Hepsi tek panelde, kod bilmeden.
          </p>
          <div className="row" style={{ marginTop: 24 }}>
            <Link className="btn primary" href="/p/zeytin-villalari" style={{ padding: '12px 22px' }}>
              Demo projeyi gez
            </Link>
            <Link className="btn" href="/giris" style={{ padding: '12px 22px' }}>
              Paneli dene
            </Link>
          </div>
        </div>
        <Link href="/p/zeytin-villalari" className="mk-shot">
          <img src="/demo-hero.jpg" alt="Demo proje görünümü" />
        </Link>
      </section>

      <section className="mk-sec">
        <h2 className="serif">Satışı hızlandıran her şey tek yerde</h2>
        <div className="grid3" style={{ marginTop: 24 }}>
          {features.map(([t, d]) => (
            <div className="feature" key={t}>
              <h3>{t}</h3>
              <p>{d}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mk-sec" id="fiyatlar">
        <h2 className="serif">Paketler</h2>
        <p className="muted">Fiyatlar USD bazındadır, fatura TL karşılığıyla kesilir. Yıllık ödemede 2 ay ücretsiz.</p>
        <div className="grid3" style={{ marginTop: 24 }}>
          {Object.entries(PLANS).map(([key, p]) => (
            <div key={key} className={`price ${key === 'pro' ? 'hot' : ''}`}>
              <b style={{ fontSize: 18 }}>{p.name}</b>
              <div className="amount">
                ${p.monthlyUsd}
                {key === 'kurumsal' && '+'}
                <span className="muted" style={{ fontSize: 15, fontWeight: 500 }}>
                  /ay
                </span>
              </div>
              <ul>
                <li>{p.projects >= 1000 ? 'Sınırsız proje' : `${p.projects} proje`}</li>
                <li>{p.units >= 1000 ? 'Sınırsız daire' : `${p.units} daireye kadar`}</li>
                <li>Proje videoları (yatay, dikey, kare)</li>
                {p.unitVideos && <li>Daire bazlı videolar</li>}
                {p.ai ? <li>Yapay zekâ satış asistanı ve içerik</li> : <li>Temel içerik şablonları</li>}
                <li>{p.removeWatermark ? 'Filigransız video ve site' : 'Videolarda proje360 filigranı'}</li>
              </ul>
            </div>
          ))}
        </div>
        <div className="card" style={{ marginTop: 18 }}>
          <div className="spread">
            <div>
              <b>Kaynak kod lisansı</b>
              <p className="muted small" style={{ margin: '4px 0 0' }}>
                Sistemi kendi sunucunuzda, kendi markanızla çalıştırın. Tek firma lisansı, kurulum desteği ve isteğe bağlı yıllık bakım.
              </p>
            </div>
            <a className="btn" href="mailto:satis@proje360.com?subject=Kaynak%20kod%20lisans%C4%B1">
              Teklif iste
            </a>
          </div>
        </div>
      </section>

      <footer className="made-with" style={{ marginTop: 40 }}>
        © {new Date().getFullYear()} proje<b style={{ color: 'var(--gold)' }}>360</b> · Demo projedeki tüm firma, proje ve görseller hayalidir.
      </footer>
    </div>
  );
}
