import 'server-only';
import { all, formatPrice, type Poi, type Project, type Unit } from './db';

const API = 'https://api.anthropic.com/v1/messages';

export function aiEnabled() {
  return !!process.env.ANTHROPIC_API_KEY;
}

async function claude(system: string, messages: { role: 'user' | 'assistant'; content: string }[], maxTokens = 800): Promise<string> {
  const res = await fetch(API, {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY!,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({ model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5', max_tokens: maxTokens, system, messages }),
  });
  if (!res.ok) throw new Error(`Yapay zekâ isteği başarısız (${res.status})`);
  const data = (await res.json()) as { content: { type: string; text?: string }[] };
  return data.content.filter((c) => c.type === 'text').map((c) => c.text).join('').trim();
}

function projectFacts(project: Project) {
  const units = all<Unit & { block_name: string | null }>(
    'SELECT u.*, b.name AS block_name FROM units u LEFT JOIN blocks b ON b.id = u.block_id WHERE u.project_id = ? ORDER BY b.name, u.floor, u.code',
    project.id,
  );
  const pois = all<Poi>('SELECT * FROM pois WHERE project_id = ? ORDER BY distance_km', project.id);
  const lines = units.map(
    (u) =>
      `${u.code} | ${u.block_name ?? '-'} | ${project.type === 'villa' ? `${u.storeys || 2} katlı villa, arsa ${u.land_m2} m², ${u.pool ? 'özel havuzlu' : 'havuzsuz'}` : `kat ${u.floor}`} | ${u.rooms} | brüt ${u.gross_m2} m² | net ${u.net_m2} m² | ${u.facade} | ${
        project.show_prices ? formatPrice(u.price, project.currency) : 'fiyat paylaşılmıyor'
      } | ${u.status}`,
  );
  return `PROJE: ${project.name} (${project.type === 'villa' ? 'villa projesi' : 'apartman projesi'})
Slogan: ${project.tagline}
Açıklama: ${project.description}
Konum: ${project.address}, ${project.district}, ${project.city} (${project.parcel})
Teslim: ${project.delivery || 'belirtilmemiş'}
İletişim: tel ${project.phone}, e-posta ${project.email}
Yakın yerler: ${pois.map((p) => `${p.name} (${p.category}) ${p.distance_km} km`).join('; ')}
DAİRELER (kod | blok | kat | oda | brüt | net | cephe | fiyat | durum):
${lines.join('\n')}`;
}

export type ChatMsg = { role: 'user' | 'assistant'; content: string };

/** Alıcıya yanıt veren satış asistanı. Yalnızca proje verisinden yanıtlar. */
export async function assistantReply(project: Project, history: ChatMsg[], planAllowsAi = true): Promise<string> {
  const question = history.at(-1)?.content ?? '';
  if (!aiEnabled() || !planAllowsAi) return ruleBasedReply(project, question);
  const system = `Sen "${project.name}" konut projesinin satış asistanısın. Türkçe, kısa (en fazla 5 cümle) ve sıcak bir dille yanıt ver.
KURALLAR:
- Yalnızca aşağıdaki proje verisini kullan. Veride olmayan bir bilgiyi (kredi oranı, aidat, kesin tarih vb.) asla uydurma; "Bu konuda satış ekibimiz size net bilgi verebilir" de ve iletişim formunu öner.
- Satıldı durumundaki daireleri önerme. Opsiyonlu daireleri "opsiyonlu" diye belirt.
- Daire önerirken daire kodunu yaz (örn. A7).
- Alıcı ilgili görünürse adını ve telefonunu bırakmasını nazikçe öner.
- Görsellerin temsili olduğunu gerekirse belirt.

${projectFacts(project)}`;
  try {
    return await claude(system, history.slice(-10), 500);
  } catch {
    return ruleBasedReply(project, question);
  }
}

function ruleBasedReply(project: Project, q: string): string {
  const text = q.toLocaleLowerCase('tr');
  const units = all<Unit>("SELECT * FROM units WHERE project_id = ? AND status != 'satildi' ORDER BY price", project.id);
  const room = text.match(/([1-5])\s*\+\s*1/);
  if (room) {
    const r = `${room[1]}+1`;
    const list = units.filter((u) => u.rooms === r).slice(0, 4);
    if (!list.length) return `Şu anda satışta ${r} daire görünmüyor. Satış ekibimiz yeni açılacak daireler için size haber verebilir; formdan bilgilerinizi bırakabilirsiniz.`;
    return `Satışta olan ${r} dairelerden bazıları: ${list
      .map((u) => `${u.code} (${u.gross_m2} m², ${u.floor === 0 ? 'zemin' : u.floor + '. kat'}${project.show_prices ? ', ' + formatPrice(u.price, project.currency) : ''})`)
      .join(', ')}. Daireler bölümünden planlarını inceleyebilirsiniz.`;
  }
  if (/fiyat|kaç para|ne kadar|tl|ücret/.test(text)) {
    if (!project.show_prices || !units.length) return 'Güncel fiyatlar için satış ekibimiz size hemen dönüş yapabilir. Formdan telefonunuzu bırakabilirsiniz.';
    return `Satıştaki dairelerin fiyatları ${formatPrice(units[0].price, project.currency)} ile ${formatPrice(units.at(-1)!.price, project.currency)} arasında değişiyor. Oda sayısı söylerseniz size uygun daireleri listeleyebilirim.`;
  }
  if (/teslim|ne zaman/.test(text)) return project.delivery ? `Planlanan teslim tarihi: ${project.delivery}.` : 'Teslim tarihi için satış ekibimiz size bilgi verecektir.';
  if (/nerede|konum|adres|uzak|okul|hastane|market/.test(text)) {
    const pois = all<Poi>('SELECT * FROM pois WHERE project_id = ? ORDER BY distance_km LIMIT 4', project.id);
    return `Proje ${[project.district, project.city].filter(Boolean).join(', ')} konumunda. Yakın çevre: ${pois.map((p) => `${p.name} ${p.distance_km} km`).join(', ')}. Konum bölümünde haritayı görebilirsiniz.`;
  }
  return `Merhaba! ${project.name} hakkında oda sayısı, fiyat, konum veya teslim tarihiyle ilgili sorularınızı yanıtlayabilirim. Örneğin "3+1 daireler" yazabilirsiniz.`;
}

export type WriteKind = 'tanitim' | 'slogan' | 'instagram' | 'ilan' | 'ceviri-en';

/** Firma paneli için otomatik içerik üretimi. */
export async function writeContent(project: Project, kind: WriteKind, planAllowsAi = true): Promise<string> {
  if (!aiEnabled() || !planAllowsAi) return templateContent(project, kind);
  const asks: Record<WriteKind, string> = {
    tanitim: 'Proje sayfası için 2 paragraflık, abartısız, güven veren bir tanıtım metni yaz. Başlık ekleme.',
    slogan: 'Bu proje için 5 farklı kısa slogan öner, her biri ayrı satırda, numarasız.',
    instagram: 'Instagram gönderisi metni yaz: 3-4 kısa satır, en fazla 3 emoji, sonda 6 ilgili hashtag.',
    ilan: 'Emlak ilan sitelerine (sahibinden vb.) uygun, madde işaretli bir ilan açıklaması yaz. Fiyat yazma.',
    'ceviri-en': 'Projenin tanıtım metnini akıcı İngilizceye çevir. Sadece çeviriyi yaz.',
  };
  const system = 'Türkiye konut pazarında deneyimli bir gayrimenkul metin yazarısın. Verilmeyen bilgiyi uydurma; olmayan özellik ekleme.';
  try {
    return await claude(system, [{ role: 'user', content: `${asks[kind]}\n\n${projectFacts(project).split('DAİRELER')[0]}` }], 900);
  } catch {
    return templateContent(project, kind);
  }
}

function templateContent(p: Project, kind: WriteKind): string {
  const loc = [p.district, p.city].filter(Boolean).join(', ');
  switch (kind) {
    case 'slogan':
      return [`${p.name}: ${loc}'de yeni bir başlangıç`, 'Aileniz için huzurlu bir yuva', 'Doğayla iç içe, şehre yakın', 'Bugün yatırım, yarın değer', 'Yaşamın keyfi burada'].join('\n');
    case 'instagram':
      return `${p.name} satışta! 🏡\n${loc} konumunda, ${p.tagline.toLocaleLowerCase('tr')}.\nDaireleri incelemek ve randevu almak için profildeki bağlantıya tıklayın.\n#konut #yenikonut #${p.city.toLocaleLowerCase('tr')} #satılıkdaire #gayrimenkul #yatırım`;
    case 'ilan':
      return `• ${p.name} — ${loc}\n• ${p.tagline}\n• Teslim: ${p.delivery || 'Bilgi için arayınız'}\n• Ayrıntılı bilgi ve randevu: ${p.phone}`;
    case 'ceviri-en':
      return `${p.name} is a new residential project in ${loc}. (Yapay zekâ anahtarı tanımlı olmadığı için otomatik çeviri yapılamadı.)`;
    default:
      return `${p.name}, ${loc} konumunda ${p.tagline ? p.tagline.toLocaleLowerCase('tr') + ' ' : ''}bir yaşam sunuyor. Farklı ihtiyaçlara uygun daire seçenekleri, ferah planlar ve sosyal alanlarıyla aileler için tasarlandı.\n\nDaireleri sitemizden inceleyebilir, size uygun daire için satış ekibimizle hemen görüşebilirsiniz.`;
  }
}

/** Talep puanlama: basit kurallar + mesaj içeriği. */
export function scoreLead(message: string, phone: string, unitId: number | null): string {
  let s = 0;
  if (phone.replace(/\D/g, '').length >= 10) s += 2;
  if (unitId) s += 2;
  if (/randevu|gel|ziyaret|ofis|bugün|yarın|hafta sonu|peşin|kredi|ödeme/i.test(message)) s += 2;
  if (message.length > 40) s += 1;
  return s >= 5 ? 'sicak' : s >= 3 ? 'ilik' : 'soguk';
}
