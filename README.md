# proje360

İnşaat ve emlak firmaları için interaktif konut projesi satış platformu. Firmalar projelerini kod bilmeden kendi panellerinden yönetir; alıcılar projeyi ekranda gezer, daire seçer, yapay zekâ asistanına soru sorar ve talep bırakır. Firmalar tek tıkla, köşesinde proje360 filigranı olan tanıtım videoları alır.

## Özellikler

**Alıcının gördüğü proje sayfası** (`/p/<proje>` veya `<proje>.proje360.com` ya da firmanın kendi alan adı)
- Uygulama gibi tam ekran deneyim: sinematik giriş, üstte cam menü ile modlar (Proje, Daireler/Villalar, 360° Tur, Filmler, Galeri, Konum, Yapım aşamaları, Katalog), arayüzü gizleme, tam ekran
- Günün saati kaydırıcısı ve "günü oynat" (aynı açının saat etiketli görselleri arasında geçiş)
- Villa projelerinde vaziyet planı üzerinde tıklanabilir villalar; apartmanlarda ana görselde bloklar
- 360° sanal tur (three.js), kategorili galeri ve büyütme, yapım aşamaları zaman çizelgesi
- Sitede yayınlanan tanıtım filmleri, proje verisinden otomatik dijital katalog (PDF olarak yazdırılabilir)
- Ana görsel üzerinde tıklanabilir blok işaretleri, sahne geçişleri (gündüz, gün batımı, gece…)
- Daire seçici: blok, oda tipi ve satış durumuna göre filtre
- Daire penceresi: kat planı, brüt/net m², cephe, fiyat, ödeme planı hesaplayıcı, daireye özel talep formu
- Galeri, harita ve yakın çevre mesafeleri, WhatsApp ve arama butonları
- Yapay zekâ satış asistanı (proje verisinden yanıtlar, veride olmayanı uydurmaz)
- KVKK onay kutulu talep formu, paylaşım önizlemesi (Open Graph) ve mobil uyum

**Firma paneli** (`/panel`)
- Genel bakış: ziyaret, talep, satış, dönüşüm oranı, en çok incelenen daireler
- Proje bilgileri ve yapay zekâ ile metin üretimi (tanıtım, slogan, Instagram, ilan, İngilizce çeviri)
- Görseller ve kat planları yükleme, ana görsel seçimi
- Blokları ana görsel üzerinde tıklayarak işaretleme
- Daireler: satır içi düzenleme, toplu fiyat güncelleme (%), Excel'den kopyala-yapıştır ile toplu yükleme
- Konum ve yakın çevre noktaları
- **Videolar:** yatay 16:9, dikey 9:16 (Reels/TikTok), kare 1:1; proje veya daire bazlı; firma logosu, başlıklar, kapanış kartı ve köşede proje360 filigranı (Kurumsal pakette kaldırılabilir)
- Talepler: satış hunisi (Yeni → Aranacak → Randevu → Teklif → Opsiyon → Satış / Kayıp), sıcak/ılık/soğuk puanlama, Excel'e aktarma
- Yayın: proje adresi, kendi alan adı bağlama, yayına alma
- Firma ayarları: logo, marka rengi, kullanıcılar

**Süper yönetici paneli** (`/admin`)
- Tüm firmalar, kullanım istatistikleri, aylık gelir özeti
- Firma oluşturma, paket değiştirme, firmayı pasife alma
- "Panele gir" ile firma adına destek verme

**Paketler:** Başlangıç (149 $), Pro (349 $), Kurumsal (799 $+). Proje/daire sınırları, yapay zekâ, daire videoları ve filigran kaldırma pakete göre açılır (`src/lib/db.ts` → `PLANS`).

## Tarayıcıda hemen deneme (GitHub Codespaces)

1. GitHub'da depo sayfasında yeşil **Code** düğmesine basın, **Codespaces** sekmesini seçin, **Create codespace on main** deyin.
2. İlk açılış kurulum nedeniyle 3–5 dakika sürer (Node, FFmpeg, paketler, derleme).
3. Kurulum bitince uygulama kendiliğinden başlar ve yeni sekmede açılır. Açılmazsa alttaki **Ports** sekmesinde 3000 numaralı portun yanındaki küre simgesine tıklayın.
4. Demo hesaplar aşağıdaki tabloda. Kullanmadığınızda Codespace'i durdurun (ücretsiz kotayı harcamasın).

## Bilgisayarda çalıştırma

Gerekenler: Node.js 22.13 veya üstü, FFmpeg.

```bash
npm install
npm run build
npm start          # http://localhost:3000
```

İlk açılışta veritabanı (`data/proje360.db`) ve demo firma otomatik oluşur:

| Hesap | E-posta | Şifre |
|---|---|---|
| Süper yönetici | `admin@proje360.local` (veya `ADMIN_EMAIL`) | `admin360` (veya `ADMIN_PASSWORD`) |
| Demo firma | `demo@proje360.local` | `demo360` |

Gerçek kurulumda `.env` dosyasında `ADMIN_EMAIL` / `ADMIN_PASSWORD` verin ve `DEMO_SEED=0` yapın.

Demo görselleri yeniden üretmek için: `npm run demo-assets` (Playwright gerekir).

## Ortam değişkenleri

`.env.example` dosyasını `.env` olarak kopyalayın.

| Değişken | Açıklama |
|---|---|
| `BASE_DOMAIN` | Ana alan adı, örn. `proje360.com`. Projeler `<proje>.BASE_DOMAIN` adresinde yayınlanır. |
| `APP_URL` | Uygulamanın tam adresi, örn. `https://proje360.com` |
| `DATA_DIR` | Veritabanı, yüklenen dosyalar ve videoların klasörü |
| `ANTHROPIC_API_KEY` | Yapay zekâ için (isteğe bağlı). Yoksa asistan ve metinler hazır şablonlarla çalışır. |
| `ANTHROPIC_MODEL` | Kullanılacak Claude modeli |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | İlk süper yönetici hesabı |
| `DEMO_SEED` | `0` yapılırsa demo firma oluşturulmaz |
| `SERVER_IP` | Panelde "kendi alan adını bağla" talimatında gösterilir |

## Sunucuya kurulum (VPS)

1. Ubuntu 24.04 VPS alın (4 GB RAM yeterli) ve Docker kurun.
2. Alan adınızın DNS ayarlarında iki kayıt açın:
   - `A` kaydı: `@` → sunucu IP adresi
   - `A` kaydı: `*` → sunucu IP adresi (tüm alt alan adları için)
3. Kodu sunucuya çekin, `.env` dosyasını doldurun.
4. `cd deploy && docker compose up -d --build`

Caddy, her alan adı için SSL sertifikasını otomatik alır; yalnızca uygulamanın onayladığı alan adlarına (`/api/domain-check`) sertifika verilir. Firmalar kendi alan adlarını panelden ekleyip A kaydını sunucuya yönlendirdiğinde site otomatik açılır.

Yedekleme: `proje360-data` Docker volume'unu (veritabanı + dosyalar) düzenli yedekleyin.

## Kaynak kod lisansı ile satış

Aynı kod tek firma için de kurulur: firmanın sunucusunda `DEMO_SEED=0` ile çalıştırılır, süper yönetici panelinden yalnızca o firma oluşturulur ve paket `kurumsal` yapılır (filigran kaldırılabilir). Yapay zekâ anahtarı firmanın kendisine aittir.

## Teknik yapı

- Next.js 15 (App Router, Server Actions), React 19, TypeScript
- SQLite (Node.js yerleşik `node:sqlite`), dosyalar diskte
- FFmpeg ile sunucu tarafında video üretimi (`src/lib/video.ts`)
- Claude API ile yapay zekâ (`src/lib/ai.ts`)
- Alan adı yönlendirme: `src/middleware.ts`

## Sıradaki adımlar

- Abonelik ödemesi (iyzico / PayTR) ve otomatik faturalama
- 360° panorama tur editörü
- WhatsApp Business API ile asistan
- Yapay zekâ seslendirmeli ve müzikli videolar
- Çoklu dil (EN, AR, RU) vitrin
- E-posta bildirimleri (yeni talep, haftalık rapor)
- Kullanıcı rollerine göre yetki ayrımı (satış temsilcisi yalnızca talepleri görsün)
