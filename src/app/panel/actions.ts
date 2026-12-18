'use server';

import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { hashPassword, requireFirmUser, requireProject } from '@/lib/auth';
import { writeContent, type WriteKind } from '@/lib/ai';
import { all, get, LEAD_STATUS, MEDIA_CATEGORIES, MEDIA_KINDS, PLANS, PROJECT_TYPES, run, slugify, UNIT_STATUS, UPLOAD_DIR, VIDEO_DIR, type Media, type Video } from '@/lib/db';
import { makePanoThumb } from '@/lib/thumbs';
import { startVideoJob, VIDEO_FORMATS, watermarkRequired } from '@/lib/video';

const str = (fd: FormData, k: string, max = 2000) => String(fd.get(k) ?? '').trim().slice(0, max);
const num = (fd: FormData, k: string) => {
  const v = String(fd.get(k) ?? '').replace(/\./g, '').replace(',', '.').replace(/[^\d.-]/g, '');
  return v === '' ? 0 : Number(v);
};
const IMG_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp']);

async function saveUpload(file: File, firmSlug: string, sub: string): Promise<string> {
  const ext = path.extname(file.name).toLowerCase();
  if (!IMG_EXT.has(ext)) throw new Error('Yalnızca JPG, PNG veya WEBP yükleyebilirsiniz.');
  if (file.size > 25 * 1024 * 1024) throw new Error('Dosya 25 MB sınırını aşıyor.');
  const rel = path.join(firmSlug, sub, `${crypto.randomBytes(8).toString('hex')}${ext}`);
  const full = path.join(UPLOAD_DIR, rel);
  fs.mkdirSync(path.dirname(full), { recursive: true });
  fs.writeFileSync(full, Buffer.from(await file.arrayBuffer()));
  return rel.split(path.sep).join('/');
}

function uniqueSlug(base: string) {
  let slug = slugify(base);
  let i = 2;
  while (get('SELECT id FROM projects WHERE slug = ?', slug)) slug = `${slugify(base)}-${i++}`;
  return slug;
}

// ---------- Projeler ----------
export async function createProject(fd: FormData) {
  const { firm } = await requireFirmUser();
  const plan = PLANS[firm.plan] ?? PLANS.baslangic;
  const count = get<{ n: number }>('SELECT COUNT(*) AS n FROM projects WHERE firm_id = ?', firm.id)!.n;
  if (count >= plan.projects) redirect('/panel?hata=paket');
  const name = str(fd, 'name', 120) || 'Yeni proje';
  const id = run('INSERT INTO projects (firm_id, slug, name, city, district) VALUES (?, ?, ?, ?, ?)', firm.id, uniqueSlug(name), name, str(fd, 'city', 80), str(fd, 'district', 80)).id;
  redirect(`/panel/proje/${id}`);
}

export async function saveProject(projectId: number, fd: FormData) {
  await requireProject(projectId);
  const lat = str(fd, 'lat'), lng = str(fd, 'lng');
  run(
    `UPDATE projects SET name = ?, tagline = ?, description = ?, city = ?, district = ?, address = ?, parcel = ?, lat = ?, lng = ?, delivery = ?,
     phone = ?, whatsapp = ?, email = ?, currency = ?, show_prices = ?, type = ? WHERE id = ?`,
    str(fd, 'name', 120), str(fd, 'tagline', 200), str(fd, 'description', 4000), str(fd, 'city', 80), str(fd, 'district', 80), str(fd, 'address', 300),
    str(fd, 'parcel', 120), lat ? Number(lat.replace(',', '.')) : null, lng ? Number(lng.replace(',', '.')) : null, str(fd, 'delivery', 60),
    str(fd, 'phone', 40), str(fd, 'whatsapp', 40).replace(/\D/g, ''), str(fd, 'email', 160), ['TRY', 'USD', 'EUR'].includes(str(fd, 'currency')) ? str(fd, 'currency') : 'TRY',
    fd.get('show_prices') ? 1 : 0, PROJECT_TYPES[str(fd, 'type')] ? str(fd, 'type') : 'apartman', projectId,
  );
  revalidatePath(`/panel/proje/${projectId}`, 'layout');
  redirect(`/panel/proje/${projectId}?kaydedildi=1`);
}

export async function aiWrite(projectId: number, kind: WriteKind): Promise<string> {
  const { project, firm } = await requireProject(projectId);
  return writeContent(project, kind, !!PLANS[firm.plan]?.ai);
}

export async function publishProject(projectId: number, fd: FormData) {
  const { project } = await requireProject(projectId);
  const slug = slugify(str(fd, 'slug', 48) || project.slug);
  if (slug !== project.slug && get('SELECT id FROM projects WHERE slug = ? AND id != ?', slug, projectId)) redirect(`/panel/proje/${projectId}/yayin?hata=adres`);
  const domain = str(fd, 'custom_domain', 120).toLowerCase().replace(/^https?:\/\//, '').replace(/\/.*$/, '').replace(/^www\./, '') || null;
  if (domain && get('SELECT id FROM projects WHERE custom_domain = ? AND id != ?', domain, projectId)) redirect(`/panel/proje/${projectId}/yayin?hata=alan`);
  run('UPDATE projects SET slug = ?, custom_domain = ?, published = ? WHERE id = ?', slug, domain, fd.get('published') ? 1 : 0, projectId);
  revalidatePath(`/panel/proje/${projectId}/yayin`);
  redirect(`/panel/proje/${projectId}/yayin?kaydedildi=1`);
}

export async function deleteProject(projectId: number) {
  const { firm } = await requireProject(projectId);
  run('DELETE FROM projects WHERE id = ? AND firm_id = ?', projectId, firm.id);
  redirect('/panel');
}

// ---------- Görseller ----------
export async function uploadMedia(projectId: number, fd: FormData) {
  const { firm, project } = await requireProject(projectId);
  const kind = MEDIA_KINDS[str(fd, 'kind')] ? str(fd, 'kind') : 'image';
  const files = fd.getAll('files').filter((f): f is File => f instanceof File && f.size > 0);
  let sort = get<{ m: number }>('SELECT COALESCE(MAX(sort), 0) AS m FROM media WHERE project_id = ?', projectId)!.m;
  for (const f of files) {
    const rel = await saveUpload(f, firm.slug, String(projectId));
    const id = run('INSERT INTO media (project_id, kind, file, title, sort) VALUES (?, ?, ?, ?, ?)', projectId, kind, rel, path.parse(f.name).name.slice(0, 80), ++sort).id;
    if (kind === 'image' && !project.hero_media_id) run('UPDATE projects SET hero_media_id = ? WHERE id = ?', id, projectId);
    if (kind === 'siteplan') run("DELETE FROM media WHERE project_id = ? AND kind = 'siteplan' AND id != ?", projectId, id);
    if (kind === 'pano') makePanoThumb(rel);
  }
  revalidatePath(`/panel/proje/${projectId}/gorseller`);
}

export async function updateMedia(projectId: number, mediaId: number, fd: FormData) {
  await requireProject(projectId);
  const unitId = num(fd, 'unit_id') || null;
  const okUnit = unitId && get('SELECT id FROM units WHERE id = ? AND project_id = ?', unitId, projectId) ? unitId : null;
  run('UPDATE media SET title = ?, sort = ?, unit_id = ? WHERE id = ? AND project_id = ?', str(fd, 'title', 120), num(fd, 'sort'), okUnit, mediaId, projectId);
  if (fd.has('category')) {
    const hour = str(fd, 'hour');
    run('UPDATE media SET category = ?, hour = ? WHERE id = ? AND project_id = ?', MEDIA_CATEGORIES[str(fd, 'category')] ? str(fd, 'category') : '', hour === '' ? null : Math.max(0, Math.min(23, Number(hour) || 0)), mediaId, projectId);
  }
  revalidatePath(`/panel/proje/${projectId}/gorseller`);
}

export async function setHero(projectId: number, mediaId: number) {
  await requireProject(projectId);
  if (get('SELECT id FROM media WHERE id = ? AND project_id = ?', mediaId, projectId)) run('UPDATE projects SET hero_media_id = ? WHERE id = ?', mediaId, projectId);
  revalidatePath(`/panel/proje/${projectId}/gorseller`);
}

export async function deleteMedia(projectId: number, mediaId: number) {
  const { project } = await requireProject(projectId);
  const m = get<Media>('SELECT * FROM media WHERE id = ? AND project_id = ?', mediaId, projectId);
  if (!m) return;
  run('DELETE FROM media WHERE id = ?', mediaId);
  run('UPDATE units SET plan_media_id = NULL WHERE plan_media_id = ?', mediaId);
  if (project.hero_media_id === mediaId) run("UPDATE projects SET hero_media_id = (SELECT id FROM media WHERE project_id = ? AND kind = 'image' ORDER BY sort LIMIT 1) WHERE id = ?", projectId, projectId);
  fs.rmSync(path.join(UPLOAD_DIR, m.file), { force: true });
  fs.rmSync(path.join(UPLOAD_DIR, `${m.file}.thumb.jpg`), { force: true });
  revalidatePath(`/panel/proje/${projectId}/gorseller`);
}

// ---------- Bloklar ----------
export async function addBlock(projectId: number, fd: FormData) {
  await requireProject(projectId);
  run('INSERT INTO blocks (project_id, name, floors) VALUES (?, ?, ?)', projectId, str(fd, 'name', 40) || 'Yeni blok', num(fd, 'floors'));
  revalidatePath(`/panel/proje/${projectId}/bloklar`);
}

export async function saveBlockPin(projectId: number, blockId: number, x: number, y: number) {
  await requireProject(projectId);
  run('UPDATE blocks SET pin_x = ?, pin_y = ? WHERE id = ? AND project_id = ?', Math.round(x * 10) / 10, Math.round(y * 10) / 10, blockId, projectId);
  revalidatePath(`/panel/proje/${projectId}/bloklar`);
}

export async function saveUnitPin(projectId: number, unitId: number, x: number, y: number) {
  await requireProject(projectId);
  run('UPDATE units SET pin_x = ?, pin_y = ? WHERE id = ? AND project_id = ?', Math.round(x * 10) / 10, Math.round(y * 10) / 10, unitId, projectId);
  revalidatePath(`/panel/proje/${projectId}/bloklar`);
}

export async function saveUnitShape(projectId: number, unitId: number, points: [number, number][] | null) {
  await requireProject(projectId);
  const clean = points && points.length >= 3 ? points.slice(0, 40).map(([x, y]) => [Math.round(Math.max(0, Math.min(100, x)) * 100) / 100, Math.round(Math.max(0, Math.min(100, y)) * 100) / 100]) : null;
  run('UPDATE units SET shape = ? WHERE id = ? AND project_id = ?', clean ? JSON.stringify(clean) : '', unitId, projectId);
  revalidatePath(`/panel/proje/${projectId}/bloklar`);
}

export async function updateBlock(projectId: number, blockId: number, fd: FormData) {
  await requireProject(projectId);
  run('UPDATE blocks SET name = ?, floors = ? WHERE id = ? AND project_id = ?', str(fd, 'name', 40), num(fd, 'floors'), blockId, projectId);
  revalidatePath(`/panel/proje/${projectId}/bloklar`);
}

export async function deleteBlock(projectId: number, blockId: number) {
  await requireProject(projectId);
  run('DELETE FROM blocks WHERE id = ? AND project_id = ?', blockId, projectId);
  revalidatePath(`/panel/proje/${projectId}/bloklar`);
}

// ---------- Daireler ----------
function checkUnitLimit(firmPlan: string, projectId: number, adding: number) {
  const plan = PLANS[firmPlan] ?? PLANS.baslangic;
  const n = get<{ n: number }>('SELECT COUNT(*) AS n FROM units WHERE project_id = ?', projectId)!.n;
  return n + adding <= plan.units;
}

export async function addUnit(projectId: number, fd: FormData) {
  const { firm } = await requireProject(projectId);
  if (!checkUnitLimit(firm.plan, projectId, 1)) redirect(`/panel/proje/${projectId}/daireler?hata=paket`);
  run(
    'INSERT INTO units (project_id, block_id, code, floor, rooms, gross_m2, net_m2, facade, price, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    projectId, num(fd, 'block_id') || null, str(fd, 'code', 20) || '?', num(fd, 'floor'), str(fd, 'rooms', 10) || '2+1', num(fd, 'gross_m2'), num(fd, 'net_m2'),
    str(fd, 'facade', 40), num(fd, 'price'), 'satilik',
  );
  revalidatePath(`/panel/proje/${projectId}/daireler`);
}

export async function updateUnit(projectId: number, unitId: number, fd: FormData) {
  await requireProject(projectId);
  const status = UNIT_STATUS[str(fd, 'status')] ? str(fd, 'status') : 'satilik';
  run(
    'UPDATE units SET block_id = ?, code = ?, floor = ?, rooms = ?, gross_m2 = ?, net_m2 = ?, facade = ?, price = ?, status = ?, plan_media_id = ? WHERE id = ? AND project_id = ?',
    num(fd, 'block_id') || null, str(fd, 'code', 20), num(fd, 'floor'), str(fd, 'rooms', 10), num(fd, 'gross_m2'), num(fd, 'net_m2'), str(fd, 'facade', 40),
    num(fd, 'price'), status, num(fd, 'plan_media_id') || null, unitId, projectId,
  );
  if (fd.has('land_m2')) run('UPDATE units SET land_m2 = ?, pool = ?, storeys = ? WHERE id = ? AND project_id = ?', num(fd, 'land_m2'), fd.get('pool') ? 1 : 0, num(fd, 'storeys'), unitId, projectId);
  revalidatePath(`/panel/proje/${projectId}/daireler`);
}

export async function setUnitStatus(projectId: number, unitId: number, status: string) {
  await requireProject(projectId);
  if (UNIT_STATUS[status]) run('UPDATE units SET status = ? WHERE id = ? AND project_id = ?', status, unitId, projectId);
  revalidatePath(`/panel/proje/${projectId}/daireler`);
}

export async function deleteUnit(projectId: number, unitId: number) {
  await requireProject(projectId);
  run('DELETE FROM units WHERE id = ? AND project_id = ?', unitId, projectId);
  revalidatePath(`/panel/proje/${projectId}/daireler`);
}

export async function bulkPrice(projectId: number, fd: FormData) {
  await requireProject(projectId);
  const pct = num(fd, 'pct');
  if (pct && Math.abs(pct) <= 100) run("UPDATE units SET price = ROUND(price * (1 + ? / 100.0) / 1000) * 1000 WHERE project_id = ? AND status != 'satildi'", pct, projectId);
  revalidatePath(`/panel/proje/${projectId}/daireler`);
}

/** CSV/Excel'den kopyala-yapıştır: kod;blok;kat;oda;brüt;net;cephe;fiyat;durum */
export async function importUnits(projectId: number, fd: FormData): Promise<string> {
  const { firm } = await requireProject(projectId);
  const text = str(fd, 'csv', 200_000);
  const rows = text.split(/\r?\n/).map((l) => l.split(/[;\t,](?=(?:[^"]*"[^"]*")*[^"]*$)/).map((c) => c.replace(/^"|"$/g, '').trim())).filter((r) => r.length >= 4 && r[0]);
  const data = rows.filter((r) => !/^kod$/i.test(r[0]));
  if (!data.length) return 'Satır bulunamadı. Biçim: kod;blok;kat;oda;brüt m²;net m²;cephe;fiyat;durum';
  let added = 0, updated = 0;
  const blocks = new Map(all<{ id: number; name: string }>('SELECT id, name FROM blocks WHERE project_id = ?', projectId).map((b) => [b.name.toLowerCase(), b.id]));
  const n = (s: string | undefined) => Number(String(s ?? '').replace(/\./g, '').replace(',', '.').replace(/[^\d.-]/g, '')) || 0;
  for (const [code, blockName, floor, rooms, gross, net, facade, price, status] of data) {
    let blockId: number | null = null;
    if (blockName) {
      const key = blockName.toLowerCase().includes('blok') ? blockName.toLowerCase() : `${blockName.toLowerCase()} blok`;
      blockId = blocks.get(key) ?? blocks.get(blockName.toLowerCase()) ?? null;
      if (!blockId) {
        const name = blockName.toLowerCase().includes('blok') ? blockName : `${blockName} Blok`;
        blockId = run('INSERT INTO blocks (project_id, name) VALUES (?, ?)', projectId, name).id;
        blocks.set(name.toLowerCase(), blockId);
      }
    }
    const st = (status || 'satilik').toLowerCase().replace('ı', 'i').replace('ş', 's');
    const stVal = st.startsWith('sat') && st.includes('ld') ? 'satildi' : st.startsWith('ops') ? 'opsiyonlu' : 'satilik';
    const existing = get<{ id: number }>('SELECT id FROM units WHERE project_id = ? AND code = ?', projectId, code);
    if (existing) {
      run('UPDATE units SET block_id = ?, floor = ?, rooms = ?, gross_m2 = ?, net_m2 = ?, facade = ?, price = ?, status = ? WHERE id = ?', blockId, n(floor), rooms || '2+1', n(gross), n(net), facade || '', n(price), stVal, existing.id);
      updated++;
    } else {
      if (!checkUnitLimit(firm.plan, projectId, 1)) return `${added} daire eklendi, ${updated} güncellendi. Paket daire sınırına ulaşıldı.`;
      run('INSERT INTO units (project_id, block_id, code, floor, rooms, gross_m2, net_m2, facade, price, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)', projectId, blockId, code, n(floor), rooms || '2+1', n(gross), n(net), facade || '', n(price), stVal);
      added++;
    }
  }
  revalidatePath(`/panel/proje/${projectId}/daireler`);
  return `${added} daire eklendi, ${updated} daire güncellendi.`;
}

// ---------- Konum ----------
export async function addPoi(projectId: number, fd: FormData) {
  await requireProject(projectId);
  run('INSERT INTO pois (project_id, name, category, distance_km) VALUES (?, ?, ?, ?)', projectId, str(fd, 'name', 80), str(fd, 'category', 40), num(fd, 'distance_km'));
  revalidatePath(`/panel/proje/${projectId}/konum`);
}
export async function deletePoi(projectId: number, poiId: number) {
  await requireProject(projectId);
  run('DELETE FROM pois WHERE id = ? AND project_id = ?', poiId, projectId);
  revalidatePath(`/panel/proje/${projectId}/konum`);
}

// ---------- Talepler ----------
export async function setLeadStatus(leadId: number, status: string) {
  const { firm } = await requireFirmUser();
  if (!(LEAD_STATUS as readonly string[]).includes(status)) return;
  run('UPDATE leads SET status = ? WHERE id = ? AND project_id IN (SELECT id FROM projects WHERE firm_id = ?)', status, leadId, firm.id);
  revalidatePath('/panel/talepler');
}

// ---------- Videolar ----------
export async function createVideo(projectId: number, fd: FormData) {
  const { firm } = await requireProject(projectId);
  const format = VIDEO_FORMATS[str(fd, 'format')] ? str(fd, 'format') : 'yatay';
  const unitId = num(fd, 'unit_id') || null;
  if (unitId && !PLANS[firm.plan]?.unitVideos) redirect(`/panel/proje/${projectId}/videolar?hata=paket`);
  if (unitId && !get('SELECT id FROM units WHERE id = ? AND project_id = ?', unitId, projectId)) return;
  const running = get<{ n: number }>("SELECT COUNT(*) AS n FROM videos WHERE status IN ('kuyrukta','hazirlaniyor') AND project_id = ?", projectId)!.n;
  if (running >= 3) redirect(`/panel/proje/${projectId}/videolar?hata=sira`);
  const id = run('INSERT INTO videos (project_id, unit_id, format) VALUES (?, ?, ?)', projectId, unitId, format).id;
  const watermark = watermarkRequired(firm) ? true : !fd.get('no_watermark');
  startVideoJob(id, { watermark });
  revalidatePath(`/panel/proje/${projectId}/videolar`);
  redirect(`/panel/proje/${projectId}/videolar`);
}

export async function toggleVideoPublic(projectId: number, videoId: number) {
  await requireProject(projectId);
  run("UPDATE videos SET public = 1 - public WHERE id = ? AND project_id = ? AND status = 'hazir'", videoId, projectId);
  revalidatePath(`/panel/proje/${projectId}/videolar`);
}

export async function deleteVideo(projectId: number, videoId: number) {
  await requireProject(projectId);
  const v = get<Video>('SELECT * FROM videos WHERE id = ? AND project_id = ?', videoId, projectId);
  if (!v) return;
  if (v.file) fs.rmSync(path.join(VIDEO_DIR, path.basename(v.file)), { force: true });
  run('DELETE FROM videos WHERE id = ?', videoId);
  revalidatePath(`/panel/proje/${projectId}/videolar`);
}

// ---------- Firma ayarları ----------
export async function saveFirm(fd: FormData) {
  const { firm } = await requireFirmUser();
  const color = /^#[0-9a-fA-F]{6}$/.test(str(fd, 'color')) ? str(fd, 'color') : firm.color;
  run('UPDATE firms SET name = ?, color = ? WHERE id = ?', str(fd, 'name', 120) || firm.name, color, firm.id);
  const logo = fd.get('logo');
  if (logo instanceof File && logo.size > 0) {
    const rel = await saveUpload(logo, firm.slug, 'logo');
    run('UPDATE firms SET logo = ? WHERE id = ?', rel, firm.id);
  }
  revalidatePath('/panel', 'layout');
  redirect('/panel/ayarlar?kaydedildi=1');
}

export async function addUser(fd: FormData) {
  const { firm, user } = await requireFirmUser();
  if (user.role !== 'owner' && user.role !== 'superadmin') redirect('/panel/ayarlar?hata=yetki');
  const email = str(fd, 'email', 160).toLowerCase();
  const pass = str(fd, 'password', 100);
  if (!email || pass.length < 8) redirect('/panel/ayarlar?hata=sifre');
  if (get('SELECT id FROM users WHERE lower(email) = ?', email)) redirect('/panel/ayarlar?hata=eposta');
  const role = ['editor', 'satis'].includes(str(fd, 'role')) ? str(fd, 'role') : 'satis';
  run('INSERT INTO users (firm_id, email, name, password_hash, role) VALUES (?, ?, ?, ?, ?)', firm.id, email, str(fd, 'name', 80) || email, hashPassword(pass), role);
  redirect('/panel/ayarlar?kaydedildi=1');
}

export async function removeUser(userId: number) {
  const { firm, user } = await requireFirmUser();
  if (user.role !== 'owner' && user.role !== 'superadmin') return;
  if (userId === user.id) return;
  run("DELETE FROM users WHERE id = ? AND firm_id = ? AND role != 'owner'", userId, firm.id);
  revalidatePath('/panel/ayarlar');
}
