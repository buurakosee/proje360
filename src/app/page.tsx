import Link from 'next/link';
import DemoForm from '@/components/landing/DemoForm';
import FeatureTabs, { type Feature } from '@/components/landing/FeatureTabs';
import Reveal from '@/components/landing/Reveal';
import { PLANS } from '@/lib/db';

export const metadata = {
  title: 'proje360 · Konut projeleri için interaktif satış deneyimi',
  description: 'Daire seçimi, 360° tur, yapay zekâ satış asistanı, hazır tanıtım videoları ve talep yönetimi. İnşaat ve emlak firmaları için tek panel.',
};

const buyer: Feature[] = [
  {
    key: 'cizgi',
    title: 'Fotoğrafın üzerinde daire seçimi',
    text: 'Alıcı binanın görseline dokunur, daire renklenir, bilgisi açılır.',
    img: '/landing/cizgiler.jpg',
    points: ['Her daire cephede çizili, satış durumuna göre renkli', 'Üzerine gelince oda, m², kat ve fiyat', 'Tıklayınca kat planı, ödeme planı ve bilgi formu'],
  },
  {
    key: 'villa',
    title: 'Vaziyet planında villa seçimi',
    text: 'Villa ve site projelerinde parsel parsel seçim.',
    img: '/landing/villalar.jpg',
    points: ['Filtrelenebilir liste ve plan yan yana', 'Arsa m², havuz, kat sayısı', 'Satıldı / opsiyonlu bilgisi anlık'],
  },
  {
    key: 'tur',
    title: '360° sanal tur',
    text: 'Örnek daireyi oda oda gezdirin.',
    img: '/landing/tur.jpg',
    points: ['360° kamera fotoğraflarını yükleyin, tur hazır', 'Telefon, tablet ve bilgisayarda tam ekran', 'Daireden doğrudan tura geçiş'],
  },
  {
    key: 'saat',
    title: 'Günün saati ve ışıklar',
    text: 'Aynı açının sabahtan geceye halleri.',
    img: '/landing/saat.jpg',
    points: ['Kaydırıcı ile saat seçimi', '“Günü oynat” ile otomatik geçiş', 'Render setinizi saatle etiketlemeniz yeterli'],
  },
  {
    key: 'galeri',
    title: 'Galeri, filmler ve katalog',
    text: 'Tüm tanıtım malzemesi tek yerde.',
    img: '/landing/katalog.jpg',
    points: ['Kategorili galeri ve tam ekran gösterim', 'Proje filmleri sitede yayında', 'Kendiliğinden oluşan dijital katalog, PDF indirme'],
  },
];

const faqs: [string, string][] = [
  ['Teknik bilgi gerekiyor mu?', 'Hayır. Görselleri yükler, daireleri Excel’den yapıştırır, yayınla dersiniz. İsterseniz kurulumu bizim ekibimiz yapar.'],
  ['Elimde render yok, sadece fotoğraf var. Olur mu?', 'Olur. Drone fotoğrafı, şantiye fotoğrafları ve 360° çekimlerle başlayabilirsiniz. Render ve 360° çekim için anlaşmalı ekiplerimizle de destek veriyoruz.'],
  ['Kendi alan adımı kullanabilir miyim?', 'Evet. Proje önce firmaniz.proje360.com adresinde açılır; kendi alan adınızı bağladığınızda SSL otomatik kurulur.'],
  ['Videolardaki proje360 yazısı kaldırılabilir mi?', 'Başlangıç ve Pro paketlerde köşede küçük bir proje360 yazısı bulunur. Kurumsal pakette ve kaynak kod lisansında kaldırılabilir.'],
  ['Kaynak kodu satın alabilir miyiz?', 'Evet. Sistemi kendi sunucunuzda, kendi markanızla çalıştırmak için tek firma kaynak kod lisansı sunuyoruz; kurulum desteği dahildir.'],
  ['Alıcı bilgileri güvende mi?', 'Formlarda KVKK onayı alınır, talepler yalnızca sizin panelinizde görünür ve dilediğiniz an Excel’e aktarabilirsiniz.'],
];

export default function Home() {
  return (
    <div className="lp">
      <nav className="lp-nav">
        <Link href="/" className="lp-logo">
          proje<b>360</b>
        </Link>
        <div className="lp-links">
          <a href="#deneyim">Alıcı deneyimi</a>
          <a href="#panel">Firma paneli</a>
          <a href="#video">Videolar</a>
          <a href="#fiyat">Fiyatlar</a>
          <a href="#sss">SSS</a>
        </div>
        <div className="lp-navcta">
          <Link href="/giris" className="lp-btn ghost sm">
            Giriş
          </Link>
          <a href="#demo" className="lp-btn gold sm">
            Demo talep et
          </a>
        </div>
      </nav>

      {/* AÇILIŞ */}
      <header className="lp-hero">
        <img className="lp-hero-bg" src="/landing/hero.jpg" alt="" />
        <div className="lp-hero-in">
          <div className="lp-eyebrow lp-rise">İnşaat ve emlak firmaları için</div>
          <h1 className="serif lp-rise" style={{ animationDelay: '0.15s' }}>
            Projenizi satın almadan önce <em>yaşatın.</em>
          </h1>
          <p className="lp-rise" style={{ animationDelay: '0.3s' }}>
            Alıcı dairesini fotoğrafın üzerinden seçer, 360° gezer, fiyatını ve ödeme planını görür, randevusunu alır. Siz hepsini tek panelden yönetir, tanıtım videolarınızı tek tıkla alırsınız.
          </p>
          <div className="lp-cta lp-rise" style={{ animationDelay: '0.45s' }}>
            <Link href="/p/zeytin-villalari" className="lp-btn gold">
              Canlı demoyu gezin
            </Link>
            <a href="#demo" className="lp-btn ghost">
              Projeniz için demo isteyin
            </a>
          </div>
          <div className="lp-trust lp-rise" style={{ animationDelay: '0.6s' }}>
            <span>Kurulum dahil</span>
            <span>Kendi alan adınız</span>
            <span>Telefon ve tablete uyumlu</span>
            <span>KVKK uyumlu formlar</span>
          </div>
        </div>
        <div className="lp-device lp-rise" style={{ animationDelay: '0.5s' }}>
          <div className="lp-device-screen">
            <iframe src="/p/zeytin-villalari?onizleme=1" title="proje360 canlı demo" loading="lazy" />
          </div>
          <span className="lp-device-tag">Canlı demo · içinde gezinebilirsiniz</span>
        </div>
        <a href="#deneyim" className="lp-scroll" aria-label="Aşağı kaydır">
          <i />
        </a>
      </header>

      {/* DEĞER */}
      <section className="lp-band">
        <Reveal className="lp-wrap lp-values">
          <div>
            <b className="serif">7/24</b>
            <span>Satış ofisiniz kapalıyken de proje gezdirilir, sorular yanıtlanır, talep toplanır.</span>
          </div>
          <div>
            <b className="serif">1 panel</b>
            <span>Daireler, fiyatlar, görseller, talepler ve videolar aynı yerde.</span>
          </div>
          <div>
            <b className="serif">3 format</b>
            <span>Yatay, Reels ve kare tanıtım videosu tek tıkla, logonuzla.</span>
          </div>
          <div>
            <b className="serif">0 kod</b>
            <span>Teknik bilgi gerekmez; kurulumu isterseniz biz yaparız.</span>
          </div>
        </Reveal>
      </section>

      {/* ALICI DENEYİMİ */}
      <section className="lp-sec" id="deneyim">
        <div className="lp-wrap">
          <Reveal>
            <div className="lp-eyebrow">Alıcının gördüğü</div>
            <h2 className="serif">Broşür değil, gezilebilir bir proje.</h2>
            <p className="lp-lead">Tam ekran, uygulama gibi çalışan proje sayfası. Alıcı satış ofisine gelmeden önce dairesini seçmiş olur.</p>
          </Reveal>
          <Reveal delay={120}>
            <FeatureTabs items={buyer} />
          </Reveal>
        </div>
      </section>

      {/* YAPAY ZEKÂ */}
      <section className="lp-sec dark">
        <div className="lp-wrap lp-split">
          <Reveal>
            <div className="lp-eyebrow">Yapay zekâ satış asistanı</div>
            <h2 className="serif">Gece ikide gelen soruyu da yanıtlar.</h2>
            <p className="lp-lead">Asistan yalnızca sizin girdiğiniz proje bilgileriyle konuşur: uygun daireleri önerir, fiyat aralığını söyler, konumu anlatır. Bilmediğini uydurmaz, alıcıyı satış ekibinize yönlendirir ve bilgilerini talep olarak kaydeder.</p>
            <ul className="lp-list">
              <li>Tanıtım metni, slogan, ilan ve Instagram metinlerini de saniyeler içinde yazar</li>
              <li>Gelen talepleri sıcak, ılık, soğuk diye sıralar</li>
              <li>Türkçe ve İngilizce içerik üretir</li>
            </ul>
          </Reveal>
          <Reveal delay={150}>
            <div className="lp-chat">
              <div className="lp-chat-head">
                <b>Satış asistanı</b>
                <small>Zeytin Villaları · örnek konuşma</small>
              </div>
              <div className="lp-msg u">Havuzlu, 5+1 villanız var mı? Bütçem 35 milyon civarı.</div>
              <div className="lp-msg a">Evet. Satışta olan 5+1 villalarımız Villa 5 (285 m², 690 m² arsa, ₺35.900.000) ve Villa 7 (285 m², 650 m² arsa, ₺34.900.000). İkisinde de özel havuz var. Hafta sonu yerinde görmek ister misiniz?</div>
              <div className="lp-msg u">Olur, cumartesi uygun.</div>
              <div className="lp-msg a">Harika. Adınızı ve telefonunuzu bırakırsanız satış ekibimiz cumartesi için saati teyit etsin.</div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* VİDEO */}
      <section className="lp-sec" id="video">
        <div className="lp-wrap lp-split rev">
          <Reveal>
            <div className="lp-videos">
              <video src="/landing/film-yatay.mp4" autoPlay muted loop playsInline className="lp-v-wide" />
              <video src="/landing/film-dikey.mp4" autoPlay muted loop playsInline className="lp-v-phone" />
            </div>
          </Reveal>
          <Reveal delay={150}>
            <div className="lp-eyebrow">Hazır video çıktıları</div>
            <h2 className="serif">Reklamınız tek tıkla hazır.</h2>
            <p className="lp-lead">Proje görsellerinizden yumuşak geçişli, yazılı ve kapanış kartlı tanıtım videoları üretilir. Bir daire için özel Reels videosu da hazırlanabilir: kat planı, m², fiyat dahil.</p>
            <ul className="lp-list">
              <li>YouTube için yatay, Instagram ve TikTok için dikey, gönderi için kare</li>
              <li>Logonuz ve marka renginizle</li>
              <li>İndirin, paylaşın ya da proje sayfanızda yayınlayın</li>
            </ul>
          </Reveal>
        </div>
      </section>

      {/* PANEL */}
      <section className="lp-sec cream" id="panel">
        <div className="lp-wrap">
          <Reveal>
            <div className="lp-eyebrow dark">Firma paneli</div>
            <h2 className="serif">Satışın kontrol odası.</h2>
            <p className="lp-lead">Görselleri yükleyin, daireleri Excel’den yapıştırın, fiyatı yüzdeyle güncelleyin. Gelen talepleri satış hunisinde takip edin.</p>
          </Reveal>
          <Reveal delay={100}>
            <div className="lp-browser big">
              <div className="lp-dots">
                <i />
                <i />
                <i />
                <span>proje360.com/panel</span>
              </div>
              <img src="/landing/panel.jpg" alt="Firma paneli" />
            </div>
          </Reveal>
          <div className="lp-grid3">
            {[
              ['Daire ve fiyat yönetimi', 'Satır içi düzenleme, toplu fiyat güncelleme, Excel’den yapıştırma, satış durumu.'],
              ['Görsel ve sınır çizimi', 'Fotoğrafa tıklayarak daire sınırları ve blok / villa işaretleri.'],
              ['Talep ve satış hunisi', 'Form, WhatsApp ve asistandan gelen talepler; aranacak, randevu, teklif, satış.'],
              ['İstatistikler', 'Ziyaret, en çok incelenen daireler, ziyaretten talebe dönüşüm.'],
              ['Ekip', 'Satış temsilcisi ve editör kullanıcıları ekleyin.'],
              ['Yayın', 'Alt alan adı hazır; kendi alan adınızı bağlayın, SSL otomatik.'],
            ].map(([t, d], i) => (
              <Reveal key={t} delay={i * 60}>
                <div className="lp-card">
                  <b>{t}</b>
                  <p>{d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ADIMLAR */}
      <section className="lp-sec dark">
        <div className="lp-wrap">
          <Reveal>
            <div className="lp-eyebrow">Nasıl çalışır</div>
            <h2 className="serif">Üç adımda yayında.</h2>
          </Reveal>
          <div className="lp-steps">
            {[
              ['01', 'Görsellerinizi gönderin', 'Render, drone, 360° çekim, kat planları ve fiyat listesi. Eksikleri birlikte tamamlarız.'],
              ['02', 'Projenizi birlikte kuralım', 'Daireleri, sınırları ve metinleri yerleştiririz; yapay zekâ metinleri hazırlar.'],
              ['03', 'Yayınlayın ve satın', 'Linkinizi reklamlarda, WhatsApp’ta ve satış ofisinde kullanın.'],
            ].map(([n, t, d], i) => (
              <Reveal key={n} delay={i * 120}>
                <div className="lp-step">
                  <span className="serif">{n}</span>
                  <b>{t}</b>
                  <p>{d}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* FİYAT */}
      <section className="lp-sec" id="fiyat">
        <div className="lp-wrap">
          <Reveal>
            <div className="lp-eyebrow">Paketler</div>
            <h2 className="serif">Projenize göre büyüyen fiyatlar.</h2>
            <p className="lp-lead">USD bazındadır, fatura TL karşılığıyla kesilir. Yıllık ödemede 2 ay ücretsiz. Kurulum ücreti ilk ay bir kez alınır.</p>
          </Reveal>
          <div className="lp-prices">
            {Object.entries(PLANS).map(([key, p], i) => (
              <Reveal key={key} delay={i * 100}>
                <div className={`lp-price ${key === 'pro' ? 'hot' : ''}`}>
                  {key === 'pro' && <span className="lp-badge">En çok tercih edilen</span>}
                  <b className="serif">{p.name}</b>
                  <div className="lp-amount">
                    ${p.monthlyUsd}
                    {key === 'kurumsal' && '+'}
                    <small>/ay</small>
                  </div>
                  <ul>
                    <li>{p.projects >= 1000 ? 'Sınırsız proje' : `${p.projects} proje`}</li>
                    <li>{p.units >= 1000 ? 'Sınırsız daire' : `${p.units} daireye kadar`}</li>
                    <li>Daire sınırları, 360° tur, galeri, katalog</li>
                    <li>Proje videoları (yatay, dikey, kare)</li>
                    {p.unitVideos && <li>Daire bazlı Reels videoları</li>}
                    {p.ai ? <li>Yapay zekâ satış asistanı ve içerik</li> : <li>Hazır içerik şablonları</li>}
                    <li>{p.removeWatermark ? 'Filigransız videolar' : 'Videolarda küçük proje360 yazısı'}</li>
                  </ul>
                  <a href="#demo" className={`lp-btn ${key === 'pro' ? 'gold' : 'ghost'}`}>
                    Bu paketle başla
                  </a>
                </div>
              </Reveal>
            ))}
          </div>
          <Reveal>
            <div className="lp-source">
              <div>
                <b className="serif">Kaynak kod lisansı</b>
                <p>Sistemi kendi sunucunuzda, kendi markanızla çalıştırın. Tek firma lisansı, kurulum desteği, isteğe bağlı yıllık bakım.</p>
              </div>
              <a href="#demo" className="lp-btn ghost">
                Teklif isteyin
              </a>
            </div>
          </Reveal>
        </div>
      </section>

      {/* SSS */}
      <section className="lp-sec cream" id="sss">
        <div className="lp-wrap lp-narrow">
          <Reveal>
            <div className="lp-eyebrow dark">Sık sorulanlar</div>
            <h2 className="serif">Merak edilenler</h2>
          </Reveal>
          {faqs.map(([q, a], i) => (
            <Reveal key={q} delay={i * 50}>
              <details className="lp-faq">
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            </Reveal>
          ))}
        </div>
      </section>

      {/* DEMO TALEBİ */}
      <section className="lp-sec lp-final" id="demo">
        <img className="lp-final-bg" src="/landing/final.jpg" alt="" />
        <div className="lp-wrap lp-split">
          <Reveal>
            <div className="lp-eyebrow">Ücretsiz demo</div>
            <h2 className="serif">Projenizi bu sistemde görmek ister misiniz?</h2>
            <p className="lp-lead">Görsellerinizi gönderin, projenizin proje360 sürümünü hazırlayıp size özel bir bağlantıyla gösterelim. Beğenmezseniz hiçbir yükümlülüğünüz yok.</p>
          </Reveal>
          <Reveal delay={150}>
            <DemoForm />
          </Reveal>
        </div>
      </section>

      <footer className="lp-foot">
        <div className="lp-wrap lp-foot-in">
          <span className="lp-logo">
            proje<b>360</b>
          </span>
          <span>Konut projeleri için interaktif satış platformu</span>
          <span className="lp-foot-links">
            <Link href="/p/zeytin-villalari">Villa demosu</Link>
            <Link href="/p/defne-konaklari">Apartman demosu</Link>
            <Link href="/giris">Firma girişi</Link>
          </span>
        </div>
        <div className="lp-wrap lp-small">© {new Date().getFullYear()} proje360 · Demo projelerdeki firma, proje, fiyat ve bilgiler temsilidir.</div>
      </footer>
    </div>
  );
}
