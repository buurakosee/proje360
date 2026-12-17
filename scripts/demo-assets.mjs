// Demo projesi için temsili görselleri SVG olarak çizer ve Playwright ile JPG/PNG'ye çevirir.
// Çalıştırma: npm run demo-assets   (çıktı: assets/demo/)
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
import fs from 'node:fs';
import path from 'node:path';

const OUT = path.resolve('assets/demo');
fs.mkdirSync(OUT, { recursive: true });

const W = 1920, H = 1080;
const rnd = (() => { let s = 42; return () => (s = (s * 16807) % 2147483647) / 2147483647; })();

const palettes = {
  day: { sky1: '#8ec5e8', sky2: '#e6f2f7', hill1: '#7fa88a', hill2: '#5d8a6c', ground: '#6f9a5b', wall: '#efe9df', wallSide: '#d6cdbf', accent: '#b5643c', glass: '#5d7f93', glassLit: '#5d7f93', road: '#7b7d80', water: '#3fb6d3', light: 0, sun: '#fff6d8' },
  sunset: { sky1: '#f08a5d', sky2: '#fbd38d', hill1: '#9a7a6a', hill2: '#6f5a55', ground: '#7b8a4f', wall: '#f3dcc4', wallSide: '#cfae94', accent: '#a4512f', glass: '#6d5f6f', glassLit: '#f7c77b', road: '#6d6463', water: '#e9a27c', light: 0.35, sun: '#ffd27a' },
  night: { sky1: '#0e1a2b', sky2: '#27415e', hill1: '#1b2a33', hill2: '#142028', ground: '#1f3127', wall: '#4a5260', wallSide: '#3a414d', accent: '#5b3a2f', glass: '#22303c', glassLit: '#ffd58a', road: '#2c2f33', water: '#2b7fa0', light: 0.6, sun: '#f3f1e3' },
};

function block(p, x, base, w, h, depth, floors, cols, label) {
  const dx = depth * 0.87, dy = depth * 0.5;
  const y0 = base - h;
  let s = '';
  // gölge
  s += `<polygon points="${x},${base} ${x + w},${base} ${x + w + dx + 40},${base - dy + 18} ${x + dx + 40},${base - dy + 18}" fill="#000" opacity=".18"/>`;
  // yan yüz
  s += `<polygon points="${x + w},${base} ${x + w + dx},${base - dy} ${x + w + dx},${y0 - dy} ${x + w},${y0}" fill="${p.wallSide}"/>`;
  // ön yüz
  s += `<rect x="${x}" y="${y0}" width="${w}" height="${h}" fill="${p.wall}"/>`;
  // dikey vurgu şeridi
  s += `<rect x="${x + w * 0.46}" y="${y0}" width="${w * 0.08}" height="${h}" fill="${p.accent}" opacity=".85"/>`;
  // çatı
  s += `<polygon points="${x},${y0} ${x + w},${y0} ${x + w + dx},${y0 - dy} ${x + dx},${y0 - dy}" fill="#5b5f63"/>`;
  s += `<polygon points="${x + 6},${y0 - 3} ${x + w - 6},${y0 - 3} ${x + w + dx - 8},${y0 - dy + 2} ${x + dx + 6},${y0 - dy + 2}" fill="#6c7075"/>`;
  const fh = h / floors;
  for (let f = 0; f < floors; f++) {
    const fy = y0 + f * fh;
    // balkon döşemesi
    s += `<rect x="${x - 6}" y="${fy + fh - 7}" width="${w + 12}" height="7" fill="#cfc7bb"/>`;
    for (let c = 0; c < cols; c++) {
      const cw = w / cols;
      if (Math.abs(x + c * cw + cw / 2 - (x + w / 2)) < w * 0.06) continue;
      const lit = rnd() < p.light;
      s += `<rect x="${x + c * cw + cw * 0.16}" y="${fy + fh * 0.18}" width="${cw * 0.68}" height="${fh * 0.6}" fill="${lit ? p.glassLit : p.glass}" opacity="${lit ? 0.95 : 0.88}"/>`;
      s += `<rect x="${x + c * cw + cw * 0.16}" y="${fy + fh * 0.18}" width="${cw * 0.68}" height="${fh * 0.08}" fill="#fff" opacity=".15"/>`;
    }
    // balkon korkuluğu
    s += `<rect x="${x - 6}" y="${fy + fh - 22}" width="${w + 12}" height="15" fill="#ffffff" opacity=".18" stroke="#8b8f93" stroke-width="1.5"/>`;
    // yan pencereler
    for (let c = 0; c < 3; c++) {
      const t0 = (c + 0.25) / 3, t1 = (c + 0.75) / 3;
      const lit = rnd() < p.light;
      const ax = x + w + dx * t0, bx = x + w + dx * t1;
      const ay = fy + fh * 0.2 - dy * t0, by = fy + fh * 0.2 - dy * t1;
      s += `<polygon points="${ax},${ay} ${bx},${by} ${bx},${by + fh * 0.55} ${ax},${ay + fh * 0.55}" fill="${lit ? p.glassLit : p.glass}" opacity=".8"/>`;
    }
  }
  return s;
}

function tree(x, y, r, p, dark = false) {
  const g = dark ? '#284234' : '#3f6b45';
  return `<rect x="${x - 3}" y="${y - 4}" width="6" height="${r * 0.9}" fill="#5a4636"/><circle cx="${x}" cy="${y - r * 0.4}" r="${r}" fill="${g}"/><circle cx="${x - r * 0.4}" cy="${y - r * 0.1}" r="${r * 0.7}" fill="${g}" opacity=".9"/><circle cx="${x + r * 0.45}" cy="${y - r * 0.05}" r="${r * 0.65}" fill="#2f5636" opacity=".8"/>`;
}

function aerial(name) {
  const p = palettes[name];
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${p.sky1}"/><stop offset="1" stop-color="${p.sky2}"/></linearGradient>
  <radialGradient id="sun"><stop offset="0" stop-color="${p.sun}"/><stop offset="1" stop-color="${p.sun}" stop-opacity="0"/></radialGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#sky)"/>`;
  s += name === 'night'
    ? Array.from({ length: 120 }, () => `<circle cx="${rnd() * W}" cy="${rnd() * 300}" r="${rnd() * 1.6 + 0.3}" fill="#fff" opacity="${rnd() * 0.8 + 0.2}"/>`).join('') + `<circle cx="1560" cy="150" r="46" fill="${p.sun}"/>`
    : `<circle cx="${name === 'sunset' ? 1500 : 1600}" cy="${name === 'sunset' ? 330 : 140}" r="260" fill="url(#sun)"/><circle cx="${name === 'sunset' ? 1500 : 1600}" cy="${name === 'sunset' ? 330 : 140}" r="60" fill="${p.sun}"/>`;
  // tepeler + göl
  s += `<path d="M0 360 C 300 290 520 330 760 300 S 1250 250 1500 300 S 1800 290 1920 320 V 520 H 0 Z" fill="${p.hill1}"/>`;
  s += `<path d="M0 400 C 260 380 600 420 900 380 S 1500 360 1920 400 V 520 H0Z" fill="${p.hill2}"/>`;
  s += `<path d="M1100 405 C 1300 392 1600 396 1920 410 V 440 C 1650 432 1350 430 1100 420 Z" fill="${p.water}" opacity=".85"/>`;
  s += `<rect y="430" width="${W}" height="${H - 430}" fill="${p.ground}"/>`;
  // uzak evler
  for (let i = 0; i < 26; i++) {
    const x = rnd() * W, y = 430 + rnd() * 60, w = 30 + rnd() * 40;
    s += `<rect x="${x}" y="${y - 22}" width="${w}" height="22" fill="${p.wall}" opacity=".7"/><polygon points="${x - 3},${y - 22} ${x + w / 2},${y - 36} ${x + w + 3},${y - 22}" fill="#a45a3f" opacity=".75"/>`;
  }
  // uzak ağaçlar
  for (let i = 0; i < 30; i++) s += tree(rnd() * W, 470 + rnd() * 70, 10 + rnd() * 10, p, name !== 'day');
  // yol
  s += `<path d="M -50 1000 C 400 900 600 860 960 850 S 1600 880 1980 960 L 1980 1030 C 1600 950 1300 925 960 925 S 400 970 -50 1080 Z" fill="${p.road}"/>`;
  s += `<path d="M -50 1040 C 400 935 600 890 960 888 S 1600 915 1980 995" stroke="#e8e2c8" stroke-width="3" stroke-dasharray="26 22" fill="none" opacity=".7"/>`;
  // site zemini
  s += `<polygon points="330,830 1590,830 1700,700 440,700" fill="#c9c1b2"/>`;
  s += `<polygon points="330,830 1590,830 1590,850 330,850" fill="#9b9385"/>`;
  // havuz
  s += `<polygon points="820,800 1130,800 1180,745 870,745" fill="${p.water}" stroke="#fff" stroke-width="6"/>`;
  s += `<polygon points="840,790 1110,790 1150,755 880,755" fill="#fff" opacity=".18"/>`;
  // bloklar
  s += block(p, 420, 760, 300, 340, 110, 5, 6, 'A');
  s += block(p, 860, 700, 300, 340, 110, 5, 6, 'B');
  s += block(p, 1300, 760, 300, 340, 110, 5, 6, 'C');
  // ağaçlar
  for (let i = 0; i < 18; i++) s += tree(350 + rnd() * 1300, 840 + rnd() * 40, 18 + rnd() * 14, p, name === 'night');
  // arabalar
  ['#d9d9d9', '#22344a', '#8a1f1f'].forEach((c, i) => { s += `<rect x="${500 + i * 420}" y="${905 - i * 10}" width="70" height="26" rx="10" fill="${c}"/>`; });
  s += `</svg>`;
  return s;
}

function street() {
  const p = palettes.day;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9fd0ee"/><stop offset="1" stop-color="#eef6f9"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#sky)"/>`;
  s += `<rect y="860" width="${W}" height="220" fill="#8c8f92"/><rect y="840" width="${W}" height="24" fill="#c8c2b6"/>`;
  s += block(p, 360, 840, 1200, 720, 0.01, 6, 12, 'A');
  for (let i = 0; i < 7; i++) s += tree(200 + i * 260, 850, 50, p);
  s += `</svg>`;
  return s;
}

function interior(kind) {
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}"><rect width="${W}" height="${H}" fill="#efe8de"/>`;
  s += `<polygon points="0,760 1920,760 1920,1080 0,1080" fill="#c89f74"/>`;
  for (let i = 0; i < 14; i++) s += `<line x1="${i * 160 - 200}" y1="1080" x2="${i * 140}" y2="760" stroke="#b88d62" stroke-width="3"/>`;
  s += `<rect x="1150" y="120" width="640" height="600" fill="#a9d3ea"/><rect x="1150" y="120" width="640" height="600" fill="none" stroke="#3a3f44" stroke-width="16"/><line x1="1470" y1="120" x2="1470" y2="720" stroke="#3a3f44" stroke-width="10"/>`;
  s += `<path d="M1150 560 C1300 520 1500 540 1790 500 V720 H1150Z" fill="#7aa883"/>`;
  s += `<rect x="1100" y="100" width="50" height="660" fill="#f6f2ea" opacity=".9"/><rect x="1790" y="100" width="50" height="660" fill="#f6f2ea" opacity=".9"/>`;
  if (kind === 'living') {
    s += `<rect x="180" y="560" width="760" height="190" rx="30" fill="#d9cfc0"/><rect x="180" y="500" width="760" height="110" rx="30" fill="#e5dccf"/><rect x="230" y="530" width="180" height="90" rx="20" fill="#f3ede4"/><rect x="430" y="530" width="180" height="90" rx="20" fill="#cbb79c"/>`;
    s += `<ellipse cx="620" cy="880" rx="330" ry="60" fill="#d8cfc2"/><rect x="420" y="820" width="400" height="40" rx="12" fill="#f4f1ec"/><circle cx="640" cy="800" r="26" fill="#c9c1b6"/><path d="M640 780 q-20 -60 10 -90 q10 50 -10 90" fill="#5f8a5b"/>`;
    s += `<rect x="980" y="300" width="8" height="460" fill="#8b7a66"/><ellipse cx="984" cy="300" rx="60" ry="40" fill="#f8f3e8"/>`;
    s += `<rect x="260" y="200" width="420" height="250" fill="#d4c3a8"/><rect x="280" y="220" width="380" height="210" fill="#9fb6a3"/>`;
  } else {
    s += `<rect x="120" y="520" width="900" height="240" fill="#f4f1ec"/><rect x="120" y="500" width="900" height="26" fill="#3d3f42"/>`;
    for (let i = 0; i < 6; i++) s += `<rect x="${130 + i * 148}" y="540" width="136" height="200" fill="#e9e4dc" stroke="#cfc8bd" stroke-width="3"/><rect x="${190 + i * 148}" y="560" width="16" height="4" fill="#7c7f83"/>`;
    for (let i = 0; i < 6; i++) s += `<rect x="${130 + i * 148}" y="140" width="136" height="230" fill="#e9e4dc" stroke="#cfc8bd" stroke-width="3"/>`;
    s += `<rect x="380" y="430" width="130" height="70" fill="#9aa2a8"/><rect x="520" y="740" width="520" height="40" fill="#3d3f42"/>`;
    s += `<rect x="560" y="660" width="460" height="24" fill="#d9d2c6"/>`;
    for (let i = 0; i < 3; i++) s += `<rect x="${600 + i * 140}" y="690" width="60" height="140" rx="8" fill="#5a4f45"/>`;
  }
  s += `</svg>`;
  return s;
}

function plan(rooms) {
  const R = {
    '2+1': [['Salon', 0, 0, 6, 4.6], ['Mutfak', 6, 0, 3.4, 3], ['Yatak odası', 0, 4.6, 4, 3.6], ['Yatak odası', 4, 4.6, 3, 3.6], ['Banyo', 7, 3, 2.4, 2.4], ['Hol', 7, 5.4, 2.4, 2.8], ['Balkon', 0, -1.4, 6, 1.4]],
    '3+1': [['Salon', 0, 0, 6.5, 5], ['Mutfak', 6.5, 0, 4, 3.2], ['Ebeveyn yatak', 0, 5, 4.5, 4], ['Yatak odası', 4.5, 5, 3.3, 4], ['Yatak odası', 7.8, 5, 3, 4], ['Banyo', 6.5, 3.2, 2.2, 1.8], ['Hol', 8.7, 3.2, 2.1, 1.8], ['Balkon', 0, -1.5, 6.5, 1.5]],
    '4+1': [['Salon', 0, 0, 7.5, 5.5], ['Mutfak', 7.5, 0, 4.5, 3.5], ['Ebeveyn yatak', 0, 5.5, 4.6, 4.4], ['Yatak odası', 4.6, 5.5, 3.4, 4.4], ['Yatak odası', 8, 5.5, 4, 4.4], ['Çalışma', 7.5, 3.5, 2.5, 2], ['Banyo', 10, 3.5, 2, 2], ['Balkon', 0, -1.6, 7.5, 1.6]],
  }[rooms];
  const sc = 120, ox = 220, oy = 260;
  let s = `<svg xmlns="http://www.w3.org/2000/svg" width="1800" height="1500"><rect width="1800" height="1500" fill="#faf8f4"/><text x="80" y="110" font-family="Inter, sans-serif" font-size="56" font-weight="700" fill="#1f2a2a">${rooms} kat planı</text><text x="80" y="160" font-family="Inter, sans-serif" font-size="28" fill="#6b7372">Temsili plandır, ölçekli değildir</text>`;
  for (const [n, x, y, w, h] of R) {
    const balcony = n === 'Balkon';
    s += `<rect x="${ox + x * sc}" y="${oy + (y + 1.6) * sc}" width="${w * sc}" height="${h * sc}" fill="${balcony ? '#e6efe6' : n === 'Banyo' ? '#e3edf3' : n === 'Mutfak' ? '#f3ece0' : '#ffffff'}" stroke="#2b3333" stroke-width="${balcony ? 4 : 10}"/>`;
    s += `<text x="${ox + (x + w / 2) * sc}" y="${oy + (y + 1.6 + h / 2) * sc}" font-family="Inter, sans-serif" font-size="34" font-weight="600" text-anchor="middle" fill="#25302f">${n}</text>`;
    s += `<text x="${ox + (x + w / 2) * sc}" y="${oy + (y + 1.6 + h / 2) * sc + 42}" font-family="Inter, sans-serif" font-size="28" text-anchor="middle" fill="#6b7372">${(w * h).toFixed(1).replace('.', ',')} m²</text>`;
  }
  s += `</svg>`;
  return s;
}

const logo = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512"><rect width="512" height="512" rx="120" fill="#1f4d45"/><text x="256" y="318" font-family="Inter, sans-serif" font-size="210" font-weight="700" text-anchor="middle" fill="#f3e3c3">YY</text></svg>`;

const jobs = [
  ['hero-day.jpg', aerial('day'), W, H],
  ['hero-sunset.jpg', aerial('sunset'), W, H],
  ['hero-night.jpg', aerial('night'), W, H],
  ['street.jpg', street(), W, H],
  ['interior-living.jpg', interior('living'), W, H],
  ['interior-kitchen.jpg', interior('kitchen'), W, H],
  ['plan-2-1.png', plan('2+1'), 1800, 1500],
  ['plan-3-1.png', plan('3+1'), 1800, 1500],
  ['plan-4-1.png', plan('4+1'), 1800, 1500],
  ['logo.png', logo, 512, 512],
];

const browser = await chromium.launch();
const page = await browser.newPage();
for (const [file, svg, w, h] of jobs) {
  await page.setViewportSize({ width: w, height: h });
  await page.setContent(`<html><body style="margin:0">${svg}</body></html>`);
  const type = file.endsWith('.png') ? 'png' : 'jpeg';
  await page.screenshot({ path: path.join(OUT, file), type, ...(type === 'jpeg' ? { quality: 86 } : { omitBackground: file === 'logo.png' }) });
  console.log('yazıldı', file);
}
await browser.close();
