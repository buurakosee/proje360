import 'server-only';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { all, get, run, UPLOAD_DIR } from './db';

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

function copyDemo(firmSlug: string, name: string): string | null {
  const src = path.join(DEMO_DIR, name);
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

  const images = [
    ['hero-day.jpg', 'Havuz ve avlu'],
    ['hero-sunset.jpg', 'Gün batımı'],
    ['hero-night.jpg', 'Gece görünümü'],
    ['street.jpg', 'Sokak cephesi'],
    ['interior-living.jpg', 'Salon (örnek daire)'],
    ['interior-kitchen.jpg', 'Mutfak (örnek daire)'],
  ];
  let heroId: number | null = null;
  images.forEach(([file, title], i) => {
    const rel = copyDemo('yildiz-yapi', file);
    if (!rel) return;
    const id = run('INSERT INTO media (project_id, kind, file, title, sort) VALUES (?, ?, ?, ?, ?)', projectId, 'image', rel, title, i).id;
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
  for (const [name, x, y] of blockPins) {
    const blockId = run('INSERT INTO blocks (project_id, name, floors, pin_x, pin_y) VALUES (?, ?, 5, ?, ?)', projectId, `${name} Blok`, x, y).id;
    let no = 1;
    for (let floor = 0; floor < 5; floor++) {
      for (const [rooms, gross, net, facade] of layout) {
        n++;
        const price = Math.round((base[rooms] * (1 + floor * 0.035) + (name === 'B' ? 150_000 : 0)) / 10_000) * 10_000;
        const status = n % 7 === 0 || n % 5 === 0 ? 'satildi' : n % 11 === 0 ? 'opsiyonlu' : 'satilik';
        run(
          'INSERT INTO units (project_id, block_id, code, floor, rooms, gross_m2, net_m2, facade, price, status, plan_media_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
          projectId, blockId, `${name}${no++}`, floor, rooms, gross, net, facade, price, status, plans[rooms] ?? null,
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
}
