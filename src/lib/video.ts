import 'server-only';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ffmpegPath } from './ffmpeg';
import { all, get, run, formatPrice, PLANS, slugify, UPLOAD_DIR, VIDEO_DIR, type Firm, type Media, type Project, type Unit, type Video } from './db';

export const VIDEO_FORMATS: Record<string, { label: string; w: number; h: number; hint: string }> = {
  yatay: { label: 'Yatay 16:9 (YouTube, web, TV)', w: 1920, h: 1080, hint: '1920×1080' },
  dikey: { label: 'Dikey 9:16 (Reels, Story, TikTok)', w: 1080, h: 1920, hint: '1080×1920' },
  kare: { label: 'Kare 1:1 (Instagram gönderi)', w: 1080, h: 1080, hint: '1080×1080' },
};

const FONT_BOLD = path.join(process.cwd(), 'assets', 'fonts', 'Inter-Bold.otf');
const FONT_REG = path.join(process.cwd(), 'assets', 'fonts', 'Inter-Medium.otf');
const CLIP = 4; // saniye, her görsel
const FADE = 0.7;
const END = 3.5; // kapanış kartı

/** Filigran: Kurumsal paket hariç her zaman açıktır. */
export function watermarkRequired(firm: Firm) {
  return !PLANS[firm.plan]?.removeWatermark;
}

function hexToFfmpeg(color: string) {
  return /^#[0-9a-fA-F]{6}$/.test(color) ? `0x${color.slice(1)}` : '0x1f4d45';
}

export function startVideoJob(videoId: number, opts: { watermark: boolean }) {
  // Arka planda çalışır; durum veritabanında güncellenir.
  renderVideo(videoId, opts).catch((err) => {
    run("UPDATE videos SET status = 'hata', error = ? WHERE id = ?", String(err?.message || err).slice(0, 900), videoId);
  });
}

async function renderVideo(videoId: number, opts: { watermark: boolean }) {
  const video = get<Video>('SELECT * FROM videos WHERE id = ?', videoId);
  if (!video) return;
  const project = get<Project>('SELECT * FROM projects WHERE id = ?', video.project_id)!;
  const firm = get<Firm>('SELECT * FROM firms WHERE id = ?', project.firm_id)!;
  const unit = video.unit_id ? get<Unit & { block_name: string | null }>('SELECT u.*, b.name AS block_name FROM units u LEFT JOIN blocks b ON b.id = u.block_id WHERE u.id = ?', video.unit_id) : undefined;
  const fmt = VIDEO_FORMATS[video.format] ?? VIDEO_FORMATS.yatay;
  const { w: W, h: H } = fmt;

  type Shot = { file: string; plan: boolean };
  let images: Shot[] = all<Media>("SELECT * FROM media WHERE project_id = ? AND kind = 'image' ORDER BY (id = ?) DESC, sort, id", project.id, project.hero_media_id ?? 0)
    .map((m) => ({ file: path.join(UPLOAD_DIR, m.file), plan: false }))
    .filter((f) => fs.existsSync(f.file))
    .slice(0, 6);
  if (unit?.plan_media_id) {
    const plan = get<Media>('SELECT * FROM media WHERE id = ?', unit.plan_media_id);
    if (plan && fs.existsSync(path.join(UPLOAD_DIR, plan.file))) images = [images[0], { file: path.join(UPLOAD_DIR, plan.file), plan: true }, ...images.slice(1, 4)].filter(Boolean);
  }
  if (images.length === 0) throw new Error('Projede görsel yok. Önce Görseller bölümünden fotoğraf yükleyin.');

  run("UPDATE videos SET status = 'hazirlaniyor', error = NULL WHERE id = ?", videoId);
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'p360-'));
  const vertical = H > W;

  const title = unit ? `${unit.block_name ?? ''} · ${unit.code}`.replace(/^ · /, '') : project.name;
  const subtitle = unit
    ? project.type === 'villa'
      ? `${unit.rooms} · ${unit.gross_m2} m² · ${unit.land_m2} m² arsa${unit.pool ? ' · Havuzlu' : ''}${project.show_prices && unit.price ? ' · ' + formatPrice(unit.price, project.currency) : ''}`
      : `${unit.rooms} · ${unit.gross_m2} m² · ${unit.floor === 0 ? 'Zemin' : unit.floor + '. kat'}${project.show_prices && unit.price ? ' · ' + formatPrice(unit.price, project.currency) : ''}`
    : [project.district, project.city].filter(Boolean).join(', ') + (project.delivery ? `  ·  Teslim: ${project.delivery}` : '');
  const tagline = unit ? project.name : project.tagline || '';
  const contact = [project.phone, project.custom_domain || `${project.slug}.${process.env.BASE_DOMAIN || 'proje360.com'}`].filter(Boolean).join('   ·   ');
  const logoPath = firm.logo ? path.join(UPLOAD_DIR, firm.logo) : '';

  // Yazılar FFmpeg yerine canvas ile resim olarak çizilir (her FFmpeg derlemesinde çalışır)
  const overlayPng = path.join(tmp, 'overlay.png');
  const endPng = path.join(tmp, 'end.png');
  const drawn = await drawOverlays({ W, H, vertical, title, subtitle, tagline, contact, firmName: firm.name, projectName: project.name, color: firm.color, watermark: opts.watermark, logo: logoPath && fs.existsSync(logoPath) ? logoPath : '', overlayPng, endPng });

  const args: string[] = ['-y', '-hide_banner', '-loglevel', 'error'];
  images.forEach((img) => args.push('-loop', '1', '-t', String(CLIP), '-i', img.file));
  const endIdx = images.length;
  if (drawn) args.push('-loop', '1', '-t', String(END), '-i', endPng);
  else args.push('-f', 'lavfi', '-t', String(END), '-i', `color=c=${hexToFfmpeg(firm.color)}:s=${W}x${H}:r=30`);
  const silentIdx = endIdx + 1;
  args.push('-f', 'lavfi', '-i', 'anullsrc=channel_layout=stereo:sample_rate=48000');
  const ovIdx = silentIdx + 1;
  if (drawn) args.push('-loop', '1', '-i', overlayPng);

  const f: string[] = [];
  const os2 = 1.18; // kaydırma payı
  images.forEach((img, i) => {
    if (img.plan) {
      const fh = Math.round((vertical ? H * 0.62 : H * 0.8) / 2) * 2, fw = Math.round(W * 0.9 / 2) * 2;
      f.push(
        `[${i}:v]scale=${fw}:${fh}:force_original_aspect_ratio=decrease,pad=${W}:${H}:(ow-iw)/2:${vertical ? `(oh-ih)/2-${Math.round(H * 0.08)}` : '(oh-ih)/2-40'}:color=0xfaf8f4,` +
          `setsar=1,fps=30,format=yuv420p[c${i}]`,
      );
      return;
    }
    const sw = Math.round(W * os2 / 2) * 2, sh = Math.round(H * os2 / 2) * 2;
    const dir = i % 2 === 0 ? `(iw-${W})*t/${CLIP}` : `(iw-${W})*(1-t/${CLIP})`;
    f.push(
      `[${i}:v]scale=${sw}:${sh}:force_original_aspect_ratio=increase,crop=${sw}:${sh},` +
        `crop=${W}:${H}:x='${dir}':y='(ih-${H})/2',setsar=1,fps=30,format=yuv420p[c${i}]`,
    );
  });
  f.push(`[${endIdx}:v]scale=${W}:${H},setsar=1,fps=30,format=yuv420p[cend]`);
  let last = 'c0';
  let offset = CLIP - FADE;
  for (let i = 1; i <= images.length; i++) {
    const next = i === images.length ? 'cend' : `c${i}`;
    const out = `x${i}`;
    f.push(`[${last}][${next}]xfade=transition=${i === images.length ? 'fade' : 'smoothleft'}:duration=${FADE}:offset=${offset.toFixed(2)}[${out}]`);
    last = out;
    offset += (i === images.length ? END : CLIP) - FADE;
  }
  const total = images.length * CLIP + END - images.length * FADE;
  const textEnd = (images.length * CLIP - images.length * FADE).toFixed(2);
  if (drawn) {
    f.push(`[${ovIdx}:v]format=rgba,fade=t=in:st=0:d=0.8:alpha=1,fade=t=out:st=${(Number(textEnd) - 0.4).toFixed(2)}:d=0.4:alpha=1[ov]`);
    f.push(`[${last}][ov]overlay=0:0:shortest=0:enable='lt(t,${textEnd})',format=yuv420p[vout]`);
  } else {
    f.push(`[${last}]format=yuv420p[vout]`);
  }

  const fileName = `${project.slug}-${video.format}${unit ? '-' + slugify(unit.code) : ''}-${videoId}.mp4`;
  const outPath = path.join(VIDEO_DIR, fileName);
  args.push(
    '-filter_complex', f.join(';'),
    '-map', '[vout]', '-map', `${silentIdx}:a`,
    '-t', total.toFixed(2),
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '21', '-pix_fmt', 'yuv420p', '-r', '30',
    '-c:a', 'aac', '-b:a', '96k', '-shortest', '-movflags', '+faststart',
    outPath,
  );

  await new Promise<void>((resolve, reject) => {
    const p = spawn(ffmpegPath(), args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    p.stderr.on('data', (d) => (err += d.toString()));
    p.on('error', reject);
    p.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`FFmpeg hata kodu ${code}: ${err.slice(-600)}`))));
  });
  fs.rmSync(tmp, { recursive: true, force: true });
  run("UPDATE videos SET status = 'hazir', file = ? WHERE id = ?", fileName, videoId);
}


type OverlayOpts = {
  W: number; H: number; vertical: boolean; title: string; subtitle: string; tagline: string; contact: string;
  firmName: string; projectName: string; color: string; watermark: boolean; logo: string; overlayPng: string; endPng: string;
};

/** Başlık bandı + filigran + logo (şeffaf) ve kapanış kartı resimlerini çizer. Canvas yüklenemezse false döner. */
async function drawOverlays(o: OverlayOpts): Promise<boolean> {
  let C: typeof import('@napi-rs/canvas');
  try {
    C = (await import('@napi-rs/canvas')) as typeof import('@napi-rs/canvas');
  } catch {
    return false;
  }
  try {
    C.GlobalFonts.registerFromPath(FONT_BOLD, 'P360Bold');
    C.GlobalFonts.registerFromPath(FONT_REG, 'P360Reg');
  } catch {}
  const { W, H } = o;
  const s = Math.min(W, H) / 1080;
  const m = Math.round(70 * s);
  const fit = (ctx: import('@napi-rs/canvas').SKRSContext2D, text: string, font: string, size: number, max: number) => {
    let sz = size;
    ctx.font = `${sz}px ${font}`;
    while (ctx.measureText(text).width > max && sz > 18) ctx.font = `${--sz}px ${font}`;
    return sz;
  };
  const logo = o.logo ? await C.loadImage(o.logo).catch(() => null) : null;
  const mark = (ctx: import('@napi-rs/canvas').SKRSContext2D) => {
    if (!o.watermark) return;
    const fs2 = Math.round(30 * s);
    ctx.font = `${fs2}px P360Bold`;
    const tw = ctx.measureText('proje360').width;
    const pad = Math.round(14 * s);
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    ctx.fillRect(W - m - tw - pad * 2, m - pad, tw + pad * 2, fs2 + pad * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.95)';
    ctx.textBaseline = 'top';
    ctx.fillText('proje360', W - m - tw - pad, m);
  };

  // Üst katman
  const c = C.createCanvas(W, H);
  const x = c.getContext('2d');
  const band = Math.round((o.vertical ? 440 : 310) * s);
  const g = x.createLinearGradient(0, H - band - 80 * s, 0, H);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.35, 'rgba(0,0,0,0.45)');
  g.addColorStop(1, 'rgba(0,0,0,0.7)');
  x.fillStyle = g;
  x.fillRect(0, H - band - 80 * s, W, band + 80 * s);
  x.textBaseline = 'alphabetic';
  x.fillStyle = 'rgba(255,255,255,0.85)';
  let y = H - band + Math.round(60 * s);
  if (o.tagline) {
    fit(x, o.tagline, 'P360Reg', Math.round(32 * s), W - m * 2);
    x.fillText(o.tagline, m, y);
  }
  y += Math.round((o.vertical ? 100 : 90) * s);
  x.fillStyle = '#fff';
  fit(x, o.title, 'P360Bold', Math.round((o.vertical ? 84 : 76) * s), W - m * 2);
  x.fillText(o.title, m, y);
  y += Math.round(64 * s);
  x.fillStyle = 'rgba(255,255,255,0.92)';
  fit(x, o.subtitle, 'P360Reg', Math.round(38 * s), W - m * 2);
  x.fillText(o.subtitle, m, y);
  x.fillStyle = 'rgba(255,255,255,0.6)';
  x.font = `${Math.round(22 * s)}px P360Reg`;
  x.fillText('Görseller temsilidir', m, H - Math.round(34 * s));
  if (logo) {
    const ls = Math.round(110 * s);
    x.drawImage(logo, m, m, ls, (ls * logo.height) / logo.width);
  }
  mark(x);
  fs.writeFileSync(o.overlayPng, c.toBuffer('image/png'));

  // Kapanış kartı
  const e = C.createCanvas(W, H);
  const ex = e.getContext('2d');
  ex.fillStyle = /^#[0-9a-fA-F]{6}$/.test(o.color) ? o.color : '#1f4d45';
  ex.fillRect(0, 0, W, H);
  ex.textAlign = 'center';
  ex.textBaseline = 'alphabetic';
  let ey = H / 2 - Math.round(40 * s);
  if (logo) {
    const ls = Math.round(130 * s);
    ex.drawImage(logo, W / 2 - ls / 2, ey - ls - Math.round(110 * s), ls, (ls * logo.height) / logo.width);
  }
  ex.fillStyle = '#fff';
  fit(ex, o.projectName, 'P360Bold', Math.round((o.vertical ? 84 : 76) * s), W - m * 2);
  ex.fillText(o.projectName, W / 2, ey);
  ey += Math.round(70 * s);
  ex.fillStyle = 'rgba(255,255,255,0.85)';
  fit(ex, o.firmName, 'P360Reg', Math.round(38 * s), W - m * 2);
  ex.fillText(o.firmName, W / 2, ey);
  ey += Math.round(70 * s);
  ex.fillStyle = 'rgba(255,255,255,0.9)';
  fit(ex, o.contact, 'P360Reg', Math.round(34 * s), W - m * 2);
  ex.fillText(o.contact, W / 2, ey);
  ex.textAlign = 'left';
  mark(ex);
  fs.writeFileSync(o.endPng, e.toBuffer('image/png'));
  return true;
}
