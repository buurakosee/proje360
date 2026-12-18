// Villa demo projesi için temsili vaziyet planı, kat planları ve logo üretir.
// Çalıştırma: node scripts/demo-villa-assets.mjs   (çıktı: assets/demo-villa/)
import { createRequire } from 'node:module';
import fs from 'node:fs';
import path from 'node:path';

const { chromium } = createRequire(import.meta.url)('playwright');
const OUT = path.resolve('assets/demo-villa');
fs.mkdirSync(OUT, { recursive: true });

const W = 1920, H = 1080;
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

// 8 villa: yolun iki yanında 4'er parsel. Konumlar (yüzde) bootstrap'teki işaretlerle aynı olmalı.
export const VILLAS = [
  { no: 1, x: 300, y: 250 }, { no: 2, x: 700, y: 250 }, { no: 3, x: 1100, y: 250 }, { no: 4, x: 1500, y: 250 },
  { no: 5, x: 300, y: 790 }, { no: 6, x: 700, y: 790 }, { no: 7, x: 1100, y: 790 }, { no: 8, x: 1500, y: 790 },
];

function tree(x, y, r, dark = '#3d6b45', light = '#5a8f5f') {
  return `<circle cx="${x + 4}" cy="${y + 5}" r="${r}" fill="#000" opacity=".18"/><circle cx="${x}" cy="${y}" r="${r}" fill="${dark}"/><circle cx="${x - r * 0.3}" cy="${y - r * 0.3}" r="${r * 0.55}" fill="${light}" opacity=".8"/>`;
}
function cypress(x, y) {
  return `<ellipse cx="${x + 3}" cy="${y + 3}" rx="7" ry="7" fill="#000" opacity=".2"/><circle cx="${x}" cy="${y}" r="7" fill="#2f5b3a"/><circle cx="${x - 2}" cy="${y - 2}" r="3.5" fill="#4b7d52"/>`;
}

function plot(v) {
  const top = v.y < 540;
  const pw = 360, ph = 380; // parsel
  const px = v.x - pw / 2, py = top ? v.y - 170 : v.y - 210;
  let s = '';
  // parsel çimi ve çit
  s += `<rect x="${px}" y="${py}" width="${pw}" height="${ph}" fill="#7fae5e" stroke="#e9e2d0" stroke-width="6"/>`;
  for (let i = 0; i < 300; i++) s += `<circle cx="${px + rnd() * pw}" cy="${py + rnd() * ph}" r="${rnd() * 3 + 1}" fill="${rnd() > 0.5 ? '#8cbb6a' : '#73a356'}" opacity=".5"/>`;
  // selvi sırası (parsel sınırları)
  for (let i = 12; i < ph; i += 22) { s += cypress(px + 10, py + i); s += cypress(px + pw - 10, py + i); }
  // villa (çatı üstten görünüş)
  const bx = v.x - 95, by = top ? v.y - 110 : v.y + 10, bw = 190, bh = 120;
  s += `<rect x="${bx + 10}" y="${by + 12}" width="${bw}" height="${bh}" fill="#000" opacity=".25"/>`;
  s += `<rect x="${bx}" y="${by}" width="${bw}" height="${bh}" rx="4" fill="#efe3cc" stroke="#cdbb98" stroke-width="3"/>`;
  s += `<rect x="${bx + 14}" y="${by + 14}" width="${bw - 28}" height="${bh - 28}" rx="2" fill="#e2d3b6"/>`;
  s += `<rect x="${bx + 60}" y="${by + 40}" width="70" height="40" fill="#d6c4a2"/>`;
  // teras ve havuz (bahçe tarafında: yoldan uzak)
  const ty = top ? by - 95 : by + bh + 12;
  s += `<rect x="${bx - 10}" y="${ty}" width="${bw + 20}" height="83" fill="#8b9096"/>`;
  s += `<rect x="${bx + 30}" y="${ty + 14}" width="120" height="55" rx="26" fill="#3fc2e0" stroke="#f4f7f8" stroke-width="5"/>`;
  s += `<rect x="${bx + 44}" y="${ty + 22}" width="60" height="10" rx="5" fill="#fff" opacity=".35"/>`;
  // kış bahçesi (çardak)
  const gx = v.no % 2 ? px + 40 : px + pw - 110;
  const gy = top ? py + 22 : py + ph - 92;
  s += `<rect x="${gx + 5}" y="${gy + 6}" width="70" height="60" fill="#000" opacity=".2"/><rect x="${gx}" y="${gy}" width="70" height="60" fill="#5f7d52" stroke="#a5743d" stroke-width="4"/>`;
  // ağaçlar
  s += tree(px + (v.no % 2 ? pw - 70 : 70), top ? py + 60 : py + ph - 60, 26);
  s += tree(px + (v.no % 2 ? pw - 60 : 60), top ? py + 150 : py + ph - 160, 18, '#5b6e3b', '#7c9152');
  // otopark (yol tarafı)
  const cy = top ? by + bh + 16 : by - 66;
  s += `<rect x="${bx + bw - 76}" y="${cy}" width="80" height="50" fill="#a9a59c"/>`;
  s += `<rect x="${bx + bw - 66}" y="${cy + 8}" width="60" height="32" rx="8" fill="${['#e6e6e6', '#2a3b52', '#7a1f1f', '#3a3a3a'][v.no % 4]}"/>`;
  // villa numarası
  s += `<text x="${bx + bw / 2}" y="${by + bh / 2 + 12}" font-family="Inter, sans-serif" font-weight="700" font-size="34" fill="#8a7650" text-anchor="middle">${v.no}</text>`;
  return s;
}

function sitePlan() {
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`;
  s += `<rect width="${W}" height="${H}" fill="#6f9a56"/>`;
  for (let i = 0; i < 1400; i++) s += `<circle cx="${rnd() * W}" cy="${rnd() * H}" r="${rnd() * 5 + 1}" fill="${rnd() > 0.5 ? '#7ca863' : '#628c4b'}" opacity=".55"/>`;
  // site içi yol
  s += `<rect x="0" y="470" width="${W}" height="140" fill="#9a958b"/>`;
  s += `<rect x="0" y="476" width="${W}" height="128" fill="#7d7b77"/>`;
  s += `<line x1="0" y1="540" x2="${W}" y2="540" stroke="#e8e1c9" stroke-width="4" stroke-dasharray="40 30"/>`;
  // giriş kapısı ve güvenlik
  s += `<rect x="1800" y="440" width="70" height="200" fill="#d9cfbd" stroke="#bfae8c" stroke-width="3"/><text x="1835" y="548" font-family="Inter" font-size="18" fill="#5d5238" text-anchor="middle" transform="rotate(-90 1835 540)">GİRİŞ</text>`;
  VILLAS.forEach((v) => (s += plot(v)));
  // site çevresi ağaçlar
  for (let i = 0; i < 40; i++) s += tree(rnd() * W, rnd() < 0.5 ? rnd() * 50 : H - rnd() * 50, 18 + rnd() * 16, '#3c6a43', '#5c8e5e');
  // kuzey oku
  s += `<g transform="translate(90 980)"><circle r="34" fill="#fff" opacity=".85"/><path d="M0 -24 L10 10 L0 4 L-10 10 Z" fill="#1f4d45"/><text y="28" font-family="Inter" font-size="14" font-weight="700" text-anchor="middle" fill="#1f4d45">K</text></g>`;
  s += `</svg>`;
  return s;
}

function floorPlan(type) {
  // Temsili iki katlı villa planı: zemin kat + 1. kat yan yana
  const sc = 62;
  const ground = type === 'A'
    ? [['Salon', 0, 0, 7.5, 6], ['Mutfak', 7.5, 0, 4.5, 4], ['Ebeveyn yatak odası', 0, 6, 5.5, 4.6], ['Giyinme', 5.5, 6, 2.5, 2.3], ['Hamam', 5.5, 8.3, 2.5, 2.3], ['Hol', 7.5, 4, 4.5, 3], ['WC', 10, 7, 2, 1.8], ['Merdiven', 8, 7, 2, 3.6], ['Teras', 0, -2.4, 12, 2.4]]
    : [['Salon', 0, 0, 7, 5.6], ['Mutfak', 7, 0, 4.2, 3.8], ['Yatak odası', 0, 5.6, 4.6, 4.2], ['Banyo', 4.6, 5.6, 2.4, 2.2], ['Hol', 7, 3.8, 4.2, 3], ['Merdiven', 7, 6.8, 2.2, 3], ['WC', 9.2, 6.8, 2, 1.8], ['Teras', 0, -2.4, 11.2, 2.4]];
  const first = type === 'A'
    ? [['Yatak odası', 0, 0, 4.5, 4.4], ['Yatak odası', 4.5, 0, 4.2, 4.4], ['Yatak odası', 8.7, 0, 3.3, 4.4], ['Banyo', 0, 4.4, 2.8, 2.4], ['Koridor', 2.8, 4.4, 5.2, 2], ['Merdiven', 8, 4.4, 2, 3.6], ['Çalışma odası', 0, 6.8, 4.5, 3.8], ['Banyo', 10, 4.4, 2, 2.4], ['Balkon', 0, -1.6, 12, 1.6]]
    : [['Yatak odası', 0, 0, 4.6, 4.4], ['Yatak odası', 4.6, 0, 4, 4.4], ['Ebeveyn yatak odası', 0, 4.4, 5.5, 4.4], ['Banyo', 8.6, 0, 2.6, 2.6], ['Koridor', 5.5, 4.4, 3.4, 2], ['Merdiven', 9, 4.4, 2.2, 3], ['Ebeveyn banyo', 5.5, 6.4, 3.4, 2.4], ['Balkon', 0, -1.6, 11.2, 1.6]];
  const draw = (rooms, ox, oy, title) => {
    let s = `<text x="${ox}" y="${oy - 185}" font-family="Inter, sans-serif" font-size="34" font-weight="700" fill="#1f2a2a">${title}</text>`;
    for (const [n, x, y, w, h] of rooms) {
      const open = n === 'Teras' || n === 'Balkon';
      const fill = open ? '#e3ede0' : /Banyo|WC|Hamam/.test(n) ? '#e3edf3' : n === 'Mutfak' ? '#f3ece0' : n === 'Merdiven' ? '#eeeae2' : '#ffffff';
      s += `<rect x="${ox + x * sc}" y="${oy + y * sc}" width="${w * sc}" height="${h * sc}" fill="${fill}" stroke="#2b3333" stroke-width="${open ? 3 : 8}"/>`;
      if (n === 'Merdiven') for (let i = 1; i < 8; i++) s += `<line x1="${ox + x * sc}" x2="${ox + (x + w) * sc}" y1="${oy + (y + (h * i) / 8) * sc}" y2="${oy + (y + (h * i) / 8) * sc}" stroke="#b9b2a5" stroke-width="2"/>`;
      const fs = w * sc < 170 ? 20 : 26;
      s += `<text x="${ox + (x + w / 2) * sc}" y="${oy + (y + h / 2) * sc}" font-family="Inter, sans-serif" font-size="${fs}" font-weight="600" text-anchor="middle" fill="#25302f">${n}</text>`;
      s += `<text x="${ox + (x + w / 2) * sc}" y="${oy + (y + h / 2) * sc + 26}" font-family="Inter, sans-serif" font-size="${fs - 3}" text-anchor="middle" fill="#6b7372">${(w * h).toFixed(1).replace('.', ',')} m²</text>`;
    }
    if (rooms === ground) s += `<rect x="${ox + 0.6 * sc}" y="${oy - 2.1 * sc}" width="${4.2 * sc}" height="${1.6 * sc}" rx="34" fill="#7fd3ea" stroke="#fff" stroke-width="4"/><text x="${ox + 2.7 * sc}" y="${oy - 1.15 * sc}" font-family="Inter" font-size="18" font-weight="600" text-anchor="middle" fill="#1d5566">Havuz</text>`;
    return s;
  };
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="1100"><rect width="1800" height="1100" fill="#faf8f4"/>`;
  s += `<text x="60" y="70" font-family="Inter, sans-serif" font-size="44" font-weight="700" fill="#1f2a2a">Tip ${type} villa · ${type === 'A' ? '5+1' : '4+1'}</text>`;
  s += `<text x="60" y="110" font-family="Inter, sans-serif" font-size="24" fill="#6b7372">Temsili plandır, ölçekli değildir</text>`;
  s += draw(ground, 60, 340, 'Zemin kat');
  s += draw(first, 980, 340, '1. kat');
  s += `</svg>`;
  return s;
}

const logo = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" rx="120" fill="#2c3e35"/><circle cx="256" cy="196" r="70" fill="none" stroke="#e9d3a5" stroke-width="18"/><path d="M150 330 Q256 250 362 330" fill="none" stroke="#e9d3a5" stroke-width="18" stroke-linecap="round"/><text x="256" y="420" font-family="Inter, sans-serif" font-size="64" font-weight="700" text-anchor="middle" fill="#e9d3a5">ZEYTİN</text></svg>`;

const jobs = [
  ['vaziyet-plani.jpg', sitePlan(), W, H],
  ['plan-tip-a.png', floorPlan('A'), 1800, 1100],
  ['plan-tip-b.png', floorPlan('B'), 1800, 1100],
  ['logo.png', logo, 512, 512],
];
const browser = await chromium.launch();
const page = await browser.newPage();
for (const [file, svg, w, h] of jobs) {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(`<html><body style="margin:0">${svg}</body></html>`);
  const type = file.endsWith('.png') ? 'png' : 'jpeg';
  await page.screenshot({ path: path.join(OUT, file), type, ...(type === 'jpeg' ? { quality: 88 } : { omitBackground: file === 'logo.png' }) });
  console.log('yazıldı', file);
}
await browser.close();
