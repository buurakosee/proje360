import 'server-only';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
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
  const txt = (name: string, value: string) => {
    const f = path.join(tmp, name);
    fs.writeFileSync(f, value);
    return f;
  };

  const vertical = H > W;
  const s = Math.min(W, H) / 1080; // yazı ölçeği
  const titleSize = Math.round((vertical ? 84 : 76) * s);
  const subSize = Math.round(38 * s);
  const margin = Math.round(70 * s);

  const title = txt('title.txt', unit ? `${unit.block_name ?? ''} · ${unit.code}`.replace(/^ · /, '') : project.name);
  const subtitle = txt(
    'sub.txt',
    unit
      ? project.type === 'villa'
        ? `${unit.rooms} · ${unit.gross_m2} m² · ${unit.land_m2} m² arsa${unit.pool ? ' · Havuzlu' : ''}${project.show_prices && unit.price ? ' · ' + formatPrice(unit.price, project.currency) : ''}`
        : `${unit.rooms} · ${unit.gross_m2} m² · ${unit.floor === 0 ? 'Zemin' : unit.floor + '. kat'}${project.show_prices && unit.price ? ' · ' + formatPrice(unit.price, project.currency) : ''}`
      : [project.district, project.city].filter(Boolean).join(', ') + (project.delivery ? `  ·  Teslim: ${project.delivery}` : ''),
  );
  const tagline = txt('tag.txt', unit ? project.name : project.tagline || ' ');
  const endName = txt('end1.txt', project.name);
  const endFirm = txt('end2.txt', firm.name);
  const endContact = txt('end3.txt', [project.phone, project.custom_domain || `${project.slug}.${process.env.BASE_DOMAIN || 'proje360.com'}`].filter(Boolean).join('   ·   '));
  const wm = txt('wm.txt', 'proje360');
  const disclaimer = txt('disc.txt', 'Görseller temsilidir');

  const args: string[] = ['-y', '-hide_banner', '-loglevel', 'error'];
  images.forEach((img) => args.push('-loop', '1', '-t', String(CLIP), '-i', img.file));
  const endIdx = images.length;
  args.push('-f', 'lavfi', '-t', String(END), '-i', `color=c=${hexToFfmpeg(firm.color)}:s=${W}x${H}:r=30`);
  const silentIdx = endIdx + 1;
  args.push('-f', 'lavfi', '-i', 'anullsrc=channel_layout=stereo:sample_rate=48000');
  const logoPath = firm.logo ? path.join(UPLOAD_DIR, firm.logo) : '';
  const hasLogo = !!logoPath && fs.existsSync(logoPath);
  const logoIdx = silentIdx + 1;
  if (hasLogo) args.push('-i', logoPath);

  const f: string[] = [];
  const os2 = 1.18; // kaydırma payı
  images.forEach((img, i) => {
    if (img.plan) {
      // Kat planı: kırpmadan sığdır, açık zemin üzerinde hafif yakınlaşma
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
  // Kapanış kartı
  f.push(
    `[${endIdx}:v]drawtext=fontfile=${FONT_BOLD}:textfile=${endName}:fontsize=${titleSize}:fontcolor=white:x=(w-tw)/2:y=h/2-${Math.round(90 * s)},` +
      `drawtext=fontfile=${FONT_REG}:textfile=${endFirm}:fontsize=${subSize}:fontcolor=white@0.85:x=(w-tw)/2:y=h/2+${Math.round(10 * s)},` +
      `drawtext=fontfile=${FONT_REG}:textfile=${endContact}:fontsize=${Math.round(34 * s)}:fontcolor=white@0.9:x=(w-tw)/2:y=h/2+${Math.round(80 * s)},format=yuv420p,setsar=1[cend]`,
  );
  // Geçişler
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
  // Başlık bandı + yazılar (kapanış kartından önce biter)
  const bandH = Math.round((vertical ? 420 : 300) * s);
  let chain =
    `[${last}]drawbox=x=0:y=ih-${bandH}:w=iw:h=${bandH}:color=black@0.38:t=fill:enable='lt(t,${textEnd})',` +
    `drawtext=fontfile=${FONT_REG}:textfile=${tagline}:fontsize=${Math.round(32 * s)}:fontcolor=white@0.85:x=${margin}:y=h-${bandH}+${Math.round(50 * s)}:enable='lt(t,${textEnd})':alpha='min(1,t/0.8)',` +
    `drawtext=fontfile=${FONT_BOLD}:textfile=${title}:fontsize=${titleSize}:fontcolor=white:x=${margin}:y=h-${bandH}+${Math.round(100 * s)}:enable='lt(t,${textEnd})':alpha='min(1,t/0.8)',` +
    `drawtext=fontfile=${FONT_REG}:textfile=${subtitle}:fontsize=${subSize}:fontcolor=white@0.92:x=${margin}:y=h-${bandH}+${Math.round(100 * s) + titleSize + Math.round(24 * s)}:enable='lt(t,${textEnd})':alpha='min(1,t/0.8)',` +
    `drawtext=fontfile=${FONT_REG}:textfile=${disclaimer}:fontsize=${Math.round(22 * s)}:fontcolor=white@0.6:x=${margin}:y=h-${Math.round(40 * s)}:enable='lt(t,${textEnd})'`;
  if (opts.watermark) {
    chain +=
      `,drawtext=fontfile=${FONT_BOLD}:textfile=${wm}:fontsize=${Math.round(30 * s)}:fontcolor=white@0.95:` +
      `box=1:boxcolor=black@0.35:boxborderw=${Math.round(14 * s)}:x=w-tw-${margin}:y=${margin}`;
  }
  if (hasLogo) {
    const lsize = Math.round(110 * s);
    f.push(chain + '[base]');
    f.push(`[${logoIdx}:v]scale=${lsize}:-1,format=rgba[logo]`);
    f.push(`[base][logo]overlay=x=${margin}:y=${margin}:enable='lt(t,${textEnd})',format=yuv420p[vout]`);
  } else {
    f.push(chain + ',format=yuv420p[vout]');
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
    const p = spawn('ffmpeg', args, { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    p.stderr.on('data', (d) => (err += d.toString()));
    p.on('error', reject);
    p.on('close', (code) => (code === 0 ? resolve() : reject(new Error(`FFmpeg hata kodu ${code}: ${err.slice(-600)}`))));
  });
  fs.rmSync(tmp, { recursive: true, force: true });
  run("UPDATE videos SET status = 'hazir', file = ? WHERE id = ?", fileName, videoId);
}
