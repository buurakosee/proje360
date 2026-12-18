import 'server-only';
import { all, get, mediaUrl, run, type Block, type Firm, type Media, type Poi, type Project, type Unit, type Video } from './db';
import { ensureBootstrap } from './bootstrap';
import { thumbUrl } from './thumbs';

export type ShowcaseData = {
  project: Pick<Project, 'id' | 'slug' | 'name' | 'tagline' | 'description' | 'city' | 'district' | 'address' | 'parcel' | 'lat' | 'lng' | 'delivery' | 'phone' | 'whatsapp' | 'email' | 'currency' | 'show_prices' | 'type'>;
  firm: { name: string; logo: string; color: string; watermark: boolean };
  heroId: number | null;
  images: { id: number; url: string; title: string; category: string; hour: number | null }[];
  stages: { id: number; url: string; title: string }[];
  films: { id: number; url: string; title: string; format: string }[];
  blocks: { id: number; name: string; floors: number; pin_x: number | null; pin_y: number | null }[];
  units: {
    id: number; code: string; block_id: number | null; floor: number; rooms: string; gross_m2: number; net_m2: number; facade: string; price: number; status: string; plan: string;
    land_m2: number; pool: number; storeys: number; pin_x: number | null; pin_y: number | null; shape: [number, number][] | null;
  }[];
  sitePlan: string;
  panoramas: { id: number; url: string; thumb: string; title: string; unit_id: number | null }[];
  pois: { name: string; category: string; distance_km: number }[];
};

export function loadShowcase(where: { slug?: string; domain?: string; draftId?: number }, countView = true): ShowcaseData | null {
  ensureBootstrap();
  const project = where.draftId
    ? get<Project>('SELECT * FROM projects WHERE id = ?', where.draftId)
    : where.slug
    ? get<Project>('SELECT * FROM projects WHERE slug = ? AND published = 1', where.slug)
    : get<Project>('SELECT * FROM projects WHERE custom_domain = ? AND published = 1', (where.domain || '').replace(/^www\./, ''));
  if (!project) return null;
  const firm = get<Firm>('SELECT * FROM firms WHERE id = ? AND active = 1', project.firm_id);
  if (!firm) return null;
  if (countView) run('UPDATE projects SET views = views + 1 WHERE id = ?', project.id);
  const media = all<Media>('SELECT * FROM media WHERE project_id = ? ORDER BY sort, id', project.id);
  const byId = new Map(media.map((m) => [m.id, m]));
  const images = media.filter((m) => m.kind === 'image');
  const heroFirst = project.hero_media_id ? [...images.filter((m) => m.id === project.hero_media_id), ...images.filter((m) => m.id !== project.hero_media_id)] : images;
  const p = project;
  return {
    project: { id: p.id, slug: p.slug, name: p.name, tagline: p.tagline, description: p.description, city: p.city, district: p.district, address: p.address, parcel: p.parcel, lat: p.lat, lng: p.lng, delivery: p.delivery, phone: p.phone, whatsapp: p.whatsapp, email: p.email, currency: p.currency, show_prices: p.show_prices, type: p.type },
    firm: { name: firm.name, logo: mediaUrl(firm.logo), color: firm.color, watermark: true },
    heroId: heroFirst[0]?.id ?? null,
    images: heroFirst.map((m) => ({ id: m.id, url: mediaUrl(m.file), title: m.title, category: m.category, hour: m.hour })),
    stages: media.filter((m) => m.kind === 'stage').map((m) => ({ id: m.id, url: mediaUrl(m.file), title: m.title })),
    films: all<Video & { unit_code: string | null }>(
      "SELECT v.*, u.code AS unit_code FROM videos v LEFT JOIN units u ON u.id = v.unit_id WHERE v.project_id = ? AND v.public = 1 AND v.status = 'hazir' ORDER BY (v.format = 'yatay') DESC, v.unit_id IS NOT NULL, v.id DESC",
      project.id,
    ).map((v) => ({ id: v.id, url: `/film/${v.file}`, title: v.unit_code ? `${v.unit_code} tanıtımı` : `${p.name} tanıtım filmi`, format: v.format })),
    blocks: all<Block>('SELECT * FROM blocks WHERE project_id = ? ORDER BY name', project.id).map((b) => ({ id: b.id, name: b.name, floors: b.floors, pin_x: b.pin_x, pin_y: b.pin_y })),
    units: all<Unit>('SELECT * FROM units WHERE project_id = ? ORDER BY block_id, floor, id', project.id).map((u) => ({
      id: u.id, code: u.code, block_id: u.block_id, floor: u.floor, rooms: u.rooms, gross_m2: u.gross_m2, net_m2: u.net_m2, facade: u.facade,
      price: p.show_prices ? u.price : 0, status: u.status, plan: u.plan_media_id ? mediaUrl(byId.get(u.plan_media_id)?.file) : '',
      land_m2: u.land_m2, pool: u.pool, storeys: u.storeys, pin_x: u.pin_x, pin_y: u.pin_y, shape: parseShape(u.shape),
    })),
    sitePlan: mediaUrl(media.find((m) => m.kind === 'siteplan')?.file),
    panoramas: media.filter((m) => m.kind === 'pano').map((m) => ({ id: m.id, url: mediaUrl(m.file), thumb: thumbUrl(m.file), title: m.title, unit_id: m.unit_id })),
    pois: all<Poi>('SELECT * FROM pois WHERE project_id = ? ORDER BY distance_km', project.id).map((x) => ({ name: x.name, category: x.category, distance_km: x.distance_km })),
  };
}

function parseShape(s: string): [number, number][] | null {
  try {
    const a = JSON.parse(s);
    return Array.isArray(a) && a.length >= 3 ? (a as [number, number][]) : null;
  } catch {
    return null;
  }
}

export function showcaseMetadata(d: ShowcaseData | null) {
  if (!d) return { title: 'Proje bulunamadı' };
  const desc = d.project.tagline || d.project.description.slice(0, 150);
  return {
    title: `${d.project.name} · ${[d.project.district, d.project.city].filter(Boolean).join(', ')}`,
    description: desc,
    openGraph: { title: d.project.name, description: desc, images: d.images[0] ? [{ url: d.images[0].url }] : [] },
  };
}
