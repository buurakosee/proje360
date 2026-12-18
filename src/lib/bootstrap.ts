import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { all, get, run, UPLOAD_DIR } from './db';
import { makePanoThumb } from './thumbs';
import { startVideoJob } from './video';

let done = false;

function hash(password: string) {
  const salt = crypto.randomBytes(16).toString('hex');
  return `${salt}:${crypto.scryptSync(password, salt, 64).toString('hex')}`;
}

/** İlk çalıştırmada süper yöneticiyi ve (DEMO_SEED=0 değilse) demo firmayı oluşturur. */
export function ensureBootstrap() {
  if (done) return;
  done = true;
  const admin = get<{ id: number }>("SELECT id FROM users WHERE role = 'superadmin' LIMIT 1");
  if (!admin) {
    const email = process.env.ADMIN_EMAIL || 'admin@proje360.local';
    const pass = process.env.ADMIN_PASSWORD || 'admin360';
    run("INSERT INTO users (firm_id, email, name, password_hash, role) VALUES (NULL, ?, 'Süper Yönetici', ?, 'superadmin')", email, hash(pass));
  }
  const anyFirm = get<{ id: number }>('SELECT id FROM firms LIMIT 1');
  if (!anyFirm && process.env.DEMO_SEED !== '0') seedDemo();
}

const DEMO_DIR = path.join(process.cwd(), 'assets', 'demo');

function copyDemo(firmSlug: string, name: string, dir = DEMO_DIR): string | null {
  const src = path.join(dir, name);
  if (!fs.existsSync(src)) return null;
  const rel = path.join(firmSlug, 'demo', name);
  const dest = path.join(UPLOAD_DIR, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(src, dest);
  return rel.split(path.sep).join('/');
}

export function seedDemo() {
  const firmId = run(
    "INSERT INTO firms (slug, name, color, plan) VALUES ('yildiz-yapi', 'Yıldız Yapı', '#1f4d45', 'pro')",
  ).id;
  run(
    "INSERT INTO users (firm_id, email, name, password_hash, role) VALUES (?, 'demo@proje360.local', 'Demo Kullanıcı', ?, 'owner')",
    firmId,
    hash('demo360'),
  );
  const logo = copyDemo('yildiz-yapi', 'logo.png');
  if (logo) run('UPDATE firms SET logo = ? WHERE id = ?', logo, firmId);

  const projectId = run(
    `INSERT INTO projects (firm_id, slug, name, tagline, description, city, district, address, parcel, lat, lng, delivery, phone, whatsapp, email, published)
     VALUES (?, 'defne-konaklari', 'Defne Konakları', 'Şehrin içinde, doğanın ortasında',
     ?, 'Kocaeli', 'Kartepe', 'Örnek Mahallesi, Defne Sokak No: 1', '1234 ada · 5 parsel', 40.7535, 30.0225, 'Aralık 2027',
     '+90 262 000 00 00', '905000000000', 'satis@ornek-yildizyapi.com', 1)`,
    firmId,
    'Defne Konakları; havuzlu peyzajı, kapalı otoparkı ve üç bloktan oluşan 60 dairesiyle ailelere sakin bir yaşam sunar. 2+1, 3+1 ve 4+1 seçenekleri, geniş balkonlar ve Sapanca Gölü manzaralı üst katlar projenin öne çıkan özellikleridir. (Demo proje — tüm bilgiler ve görseller temsilidir.)',
  ).id;

  const images: [string, string, string, number | null][] = [
    ['hero-day.jpg', 'Havuz ve avlu', 'havadan', 12],
    ['hero-sunset.jpg', 'Gün batımı', 'aksam', 18],
    ['hero-night.jpg', 'Gece görünümü', 'aksam', 21],
    ['street.jpg', 'Sokak cephesi', 'cephe', null],
    ['interior-living.jpg', 'Salon (örnek daire)', 'ic', null],
    ['interior-kitchen.jpg', 'Mutfak (örnek daire)', 'ic', null],
  ];
  let heroId: number | null = null;
  images.forEach(([file, title, category, hour], i) => {
    const rel = copyDemo('yildiz-yapi', file);
    if (!rel) return;
    const id = run('INSERT INTO media (project_id, kind, file, title, sort, category, hour) VALUES (?, ?, ?, ?, ?, ?, ?)', projectId, 'image', rel, title, i, category, hour).id;
    if (i === 0) heroId = id;
  });
  if (heroId) run('UPDATE projects SET hero_media_id = ? WHERE id = ?', heroId, projectId);

  const plans: Record<string, number | null> = {};
  for (const [rooms, file] of [['2+1', 'plan-2-1.png'], ['3+1', 'plan-3-1.png'], ['4+1', 'plan-4-1.png']]) {
    const rel = copyDemo('yildiz-yapi', file);
    plans[rooms] = rel ? run("INSERT INTO media (project_id, kind, file, title) VALUES (?, 'plan', ?, ?)", projectId, rel, `${rooms} kat planı`).id : null;
  }

  const blockPins: [string, number, number][] = [['A', 32, 33], ['B', 55, 27], ['C', 78, 33]];
  const layout: [string, number, number, string][] = [
    ['2+1', 98, 82, 'Güney'],
    ['3+1', 132, 112, 'Güney-Batı'],
    ['3+1', 128, 108, 'Kuzey-Doğu'],
    ['4+1', 168, 145, 'Güney-Doğu'],
  ];
  const base: Record<string, number> = { '2+1': 4_350_000, '3+1': 6_450_000, '4+1': 9_200_000 };
  let n = 0;
  for (const [bi, [name, x, y]] of blockPins.entries()) {
    const blockId = run('INSERT INTO blocks (project_id, name, floors, pin_x, pin_y) VALUES (?, ?, 5, ?, ?)', projectId, `${name} Blok`, x, y).id;
    let no = 1;
    for (let floor = 0; floor < 5; floor++) {
      for (const [li, [rooms, gross, net, facade]] of layout.entries()) {
        n++;
        const price = Math.round((base[rooms] * (1 + floor * 0.035) + (name === 'B' ? 150_000 : 0)) / 10_000) * 10_000;
        const status = n % 7 === 0 || n % 5 === 0 ? 'satildi' : n % 11 === 0 ? 'opsiyonlu' : 'satilik';
        run(
          'INSERT INTO units (project_id, block_id, code, floor, rooms, gross_m2, net_m2, facade, price, status, plan_media_id, shape) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          projectId, blockId, `${name}${no++}`, floor, rooms, gross, net, facade, price, status, plans[rooms] ?? null, defneShape(bi, floor, li),
        );
      }
    }
  }

  const pois: [string, string, number][] = [
    ['Ortaokul', 'Eğitim', 0.6],
    ['Market', 'Alışveriş', 0.8],
    ['Aile sağlığı merkezi', 'Sağlık', 1.2],
    ['Spor salonu', 'Spor', 1.5],
    ['Devlet hastanesi', 'Sağlık', 4.5],
    ['Sapanca Gölü sahili', 'Doğa', 6],
    ['İzmit merkezi', 'Merkez', 14],
    ['Kartepe Kayak Merkezi', 'Doğa', 22],
  ];
  for (const [name, cat, km] of pois) run('INSERT INTO pois (project_id, name, category, distance_km) VALUES (?, ?, ?, ?)', projectId, name, cat, km);

  const units = all<{ id: number; code: string }>('SELECT id, code FROM units WHERE project_id = ? LIMIT 5', projectId);
  const leads: [string, string, string, string, string][] = [
    ['Ayşe K.', '+90 532 000 00 01', '3+1 güney cephe dairelerin ödeme planını öğrenmek istiyorum.', 'yeni', 'instagram'],
    ['Mehmet T.', '+90 533 000 00 02', 'Hafta sonu satış ofisine gelebilir miyiz?', 'randevu', 'google'],
    ['Zeynep A.', '+90 534 000 00 03', '4+1 için kredi kullanabilir miyim?', 'aranacak', 'asistan'],
  ];
  leads.forEach(([name, phone, msg, status, source], i) =>
    run(
      "INSERT INTO leads (project_id, unit_id, name, phone, message, status, source, kvkk, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, datetime('now', ?))",
      projectId, units[i]?.id ?? null, name, phone, msg, status, source, `-${i * 26} hours`,
    ),
  );
  run('UPDATE projects SET views = 1248 WHERE id = ?', projectId);
  seedVilla(firmId);
}


/** Demo apartman görselindeki (1920×1080) cephe geometrisinden daire sınırı üretir (yüzde). */
function defneShape(blockIdx: number, floor: number, idx: number): string {
  const geo = [ { x: 420, base: 760 }, { x: 860, base: 700 }, { x: 1300, base: 760 } ][blockIdx];
  const w = 300, h = 340, floors = 5, fh = h / floors, dx = 110 * 0.87, dy = 55;
  const yTop = geo.base - h + (floors - 1 - floor) * fh, yBot = yTop + fh;
  let pts: [number, number][];
  if (idx < 3) {
    const x0 = geo.x + (w / 3) * idx, x1 = x0 + w / 3;
    pts = [[x0, yTop], [x1, yTop], [x1, yBot], [x0, yBot]];
  } else {
    const xs = geo.x + w;
    pts = [[xs, yTop], [xs + dx, yTop - dy], [xs + dx, yBot - dy], [xs, yBot]];
  }
  return JSON.stringify(pts.map(([x, y]) => [Math.round((x / 1920) * 10000) / 100, Math.round((y / 1080) * 10000) / 100]));
}

/** Demo vaziyet planındaki villa parsellerinin sınırı (yüzde). */
function villaShape(no: number): string {
  const xs = [300, 700, 1100, 1500];
  const cx = xs[(no - 1) % 4], top = no <= 4;
  const cy = top ? 250 : 790;
  const px = cx - 180, py = top ? cy - 170 : cy - 210, pw = 360, ph = 380;
  const pts = [[px, py], [px + pw, py], [px + pw, py + ph], [px, py + ph]];
  return JSON.stringify(pts.map(([x, y]) => [Math.round((x / 1920) * 10000) / 100, Math.round((y / 1080) * 10000) / 100]));
}

const VILLA_DIR = path.join(process.cwd(), 'assets', 'demo-villa');

/** 8 villalık demo proje: gerçek 360° fotoğraflar + temsili plan ve bilgiler. */
export function seedVilla(firmId: number) {
  const firm = 'yildiz-yapi';
  const projectId = run(
    `INSERT INTO projects (firm_id, slug, name, tagline, description, city, district, address, parcel, lat, lng, delivery, phone, whatsapp, email, published, type)
     VALUES (?, 'zeytin-villalari', 'Zeytin Villaları', 'Her villaya özel havuz, bahçe ve kış bahçesi',
     ?, 'Kocaeli', 'Kartepe', 'Örnek Mahallesi, Zeytin Sokak', '2345 ada · 8 parsel', 40.7442, 30.0381, 'Teslime hazır',
     '+90 262 000 00 00', '905000000000', 'satis@ornek-yildizyapi.com', 1, 'villa')`,
    firmId,
    'Zeytin Villaları, güvenlikli site içinde yalnızca 8 müstakil villadan oluşur. Her villanın kendi havuzu, peyzajlı bahçesi, cam kış bahçesi ve kapalı otoparkı vardır. Zemin katta bahçeye ve havuza açılan geniş salon, hamamlı ve giyinme odalı ebeveyn yatak odası; üst katta yatak odaları ve balkonlar yer alır. Villalar teslime hazırdır; 360° tur ile her odayı şimdi gezebilirsiniz. (Demo proje — proje adı, firma, fiyat ve ölçüler temsilidir; 360° fotoğraflar gerçek bir villaya aittir.)',
  ).id;

  const photos: [string, string, string][] = [
    ['dis-havuz-cephe.jpg', 'Havuz ve villa cephesi', 'cephe'],
    ['salon-havuz-manzarasi.jpg', 'Havuza açılan salon', 'ic'],
    ['dis-bahce-palmiye.jpg', 'Bahçe ve havuz', 'bahce'],
    ['dis-bahce-havuz.jpg', 'Peyzajlı bahçe', 'bahce'],
    ['dis-kis-bahcesi.jpg', 'Cam kış bahçesi', 'bahce'],
    ['ebeveyn-yatak-odasi.jpg', 'Bahçeye açılan ebeveyn yatak odası', 'ic'],
    ['giris-holu.jpg', 'Giriş holü ve mutfak', 'ic'],
    ['merdiven.jpg', 'Merdiven ve galeri boşluğu', 'ic'],
    ['hamam.jpg', 'Hamam', 'ic'],
  ];
  let heroId: number | null = null;
  photos.forEach(([file, title, category], i) => {
    const rel = copyPhoto(firm, file);
    if (!rel) return;
    const id = run("INSERT INTO media (project_id, kind, file, title, sort, category) VALUES (?, 'image', ?, ?, ?, ?)", projectId, rel, title, i, category).id;
    if (i === 0) heroId = id;
  });
  if (heroId) run('UPDATE projects SET hero_media_id = ? WHERE id = ?', heroId, projectId);
  const site = copyDemo(firm, 'vaziyet-plani.jpg', VILLA_DIR);
  if (site) run("INSERT INTO media (project_id, kind, file, title) VALUES (?, 'siteplan', ?, 'Vaziyet planı')", projectId, site);
  const planA = copyDemo(firm, 'plan-tip-a.png', VILLA_DIR);
  const planB = copyDemo(firm, 'plan-tip-b.png', VILLA_DIR);
  const planAId = planA ? run("INSERT INTO media (project_id, kind, file, title) VALUES (?, 'plan', ?, 'Tip A · 5+1 kat planı')", projectId, planA).id : null;
  const planBId = planB ? run("INSERT INTO media (project_id, kind, file, title) VALUES (?, 'plan', ?, 'Tip B · 4+1 kat planı')", projectId, planB).id : null;

  const panos: [string, string][] = [
    ['03', 'Havuz başı'], ['02', 'Bahçe ve havuz'], ['04', 'Bahçe'], ['05', 'Kış bahçesi'], ['01', 'Yan bahçe'],
    ['06', 'Salon'], ['07', 'Giriş holü ve mutfak'], ['10', 'Ebeveyn yatak odası'], ['09', 'Giyinme odası'], ['08', 'Hamam'],
    ['12', 'Koridor'], ['11', 'Yatak odası 1'], ['13', 'Yatak odası 2'], ['14', 'Yatak odası 3'], ['15', 'Banyo'], ['16', 'Merdiven ve üst kat'],
  ];
  panos.forEach(([n, title], i) => {
    const rel = copyDemo(firm, `${n}.jpg`, path.join(VILLA_DIR, 'pano'));
    if (!rel) return;
    run("INSERT INTO media (project_id, kind, file, title, sort) VALUES (?, 'pano', ?, ?, ?)", projectId, rel, title, i);
    makePanoThumb(rel);
  });

  // 8 villa: konumlar vaziyet planındaki villa çatılarıyla eşleşir (yüzde)
  const villas: [number, number, number, string, number, number, number, string][] = [
    // no, pin_x, pin_y, tip, kapalı m², arsa m², fiyat, durum
    [1, 15.6, 18.5, 'A', 285, 640, 34_500_000, 'satildi'],
    [2, 36.5, 18.5, 'B', 248, 580, 29_800_000, 'satilik'],
    [3, 57.3, 18.5, 'A', 285, 620, 34_200_000, 'opsiyonlu'],
    [4, 78.1, 18.5, 'B', 248, 600, 30_400_000, 'satilik'],
    [5, 15.6, 79.6, 'A', 285, 690, 35_900_000, 'satilik'],
    [6, 36.5, 79.6, 'B', 248, 610, 30_100_000, 'satildi'],
    [7, 57.3, 79.6, 'A', 285, 650, 34_900_000, 'satilik'],
    [8, 78.1, 79.6, 'B', 248, 700, 31_500_000, 'satilik'],
  ];
  for (const [no, x, y, tip, gross, land, price, status] of villas) {
    run(
      `INSERT INTO units (project_id, code, floor, rooms, gross_m2, net_m2, facade, price, status, plan_media_id, land_m2, pool, storeys, pin_x, pin_y, shape)
       VALUES (?, ?, 0, ?, ?, ?, ?, ?, ?, ?, ?, 1, 2, ?, ?, ?)`,
      projectId, `Villa ${no}`, tip === 'A' ? '5+1' : '4+1', gross, Math.round(gross * 0.82), no <= 4 ? 'Güney' : 'Kuzey-Güney', price, status,
      tip === 'A' ? planAId : planBId, land, x, y, villaShape(no),
    );
  }
  const pois: [string, string, number][] = [
    ['İlkokul', 'Eğitim', 0.9], ['Market', 'Alışveriş', 1.1], ['Sağlık merkezi', 'Sağlık', 1.8], ['Sapanca Gölü', 'Doğa', 5.5],
    ['Kartepe Teleferik', 'Doğa', 9], ['Anadolu Otoyolu bağlantısı', 'Ulaşım', 4], ['İzmit merkezi', 'Merkez', 16],
  ];
  for (const [name, cat, km] of pois) run('INSERT INTO pois (project_id, name, category, distance_km) VALUES (?, ?, ?, ?)', projectId, name, cat, km);
  const v2 = get<{ id: number }>("SELECT id FROM units WHERE project_id = ? AND code = 'Villa 2'", projectId);
  run("INSERT INTO leads (project_id, unit_id, name, phone, message, status, source, score, kvkk) VALUES (?, ?, 'Selin D.', '+90 535 000 00 04', 'Villa 2 için hafta sonu yerinde görmek istiyoruz. Peşin ödemede indirim var mı?', 'yeni', 'instagram', 'sicak', 1)", projectId, v2?.id ?? null);
  run('UPDATE projects SET views = 864 WHERE id = ?', projectId);
  // Sitede yayınlanan demo filmleri (arka planda üretilir)
  const film = run("INSERT INTO videos (project_id, format, public) VALUES (?, 'yatay', 1)", projectId).id;
  startVideoJob(film, { watermark: true });
  const reels = run("INSERT INTO videos (project_id, unit_id, format, public) VALUES (?, ?, 'dikey', 1)", projectId, v2?.id ?? null).id;
  startVideoJob(reels, { watermark: true });
}

function copyPhoto(firmSlug: string, file: string) {
  return copyDemo(firmSlug, file, path.join(VILLA_DIR, 'photos'));
}
