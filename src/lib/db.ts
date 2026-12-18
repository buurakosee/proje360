import 'server-only';
import { connection, initConnection, type Db } from './sqlite';
import fs from 'node:fs';
import path from 'node:path';

export const DATA_DIR = path.resolve(process.env.DATA_DIR || './data');
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
export const VIDEO_DIR = path.join(DATA_DIR, 'videos');

const SCHEMA = `
CREATE TABLE IF NOT EXISTS firms (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  logo TEXT,
  color TEXT NOT NULL DEFAULT '#1f4d45',
  plan TEXT NOT NULL DEFAULT 'baslangic',
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  firm_id INTEGER REFERENCES firms(id) ON DELETE CASCADE,
  email TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'owner',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS projects (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  firm_id INTEGER NOT NULL REFERENCES firms(id) ON DELETE CASCADE,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  tagline TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  district TEXT NOT NULL DEFAULT '',
  address TEXT NOT NULL DEFAULT '',
  parcel TEXT NOT NULL DEFAULT '',
  lat REAL,
  lng REAL,
  delivery TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  whatsapp TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  currency TEXT NOT NULL DEFAULT 'TRY',
  show_prices INTEGER NOT NULL DEFAULT 1,
  hero_media_id INTEGER,
  custom_domain TEXT UNIQUE,
  published INTEGER NOT NULL DEFAULT 0,
  views INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS blocks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  floors INTEGER NOT NULL DEFAULT 0,
  pin_x REAL,
  pin_y REAL
);
CREATE TABLE IF NOT EXISTS units (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  block_id INTEGER REFERENCES blocks(id) ON DELETE SET NULL,
  code TEXT NOT NULL,
  floor INTEGER NOT NULL DEFAULT 0,
  rooms TEXT NOT NULL DEFAULT '2+1',
  gross_m2 REAL NOT NULL DEFAULT 0,
  net_m2 REAL NOT NULL DEFAULT 0,
  facade TEXT NOT NULL DEFAULT '',
  price REAL NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'satilik',
  plan_media_id INTEGER,
  views INTEGER NOT NULL DEFAULT 0,
  note TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS media (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  kind TEXT NOT NULL DEFAULT 'image',
  file TEXT NOT NULL,
  title TEXT NOT NULL DEFAULT '',
  sort INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS pois (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT '',
  distance_km REAL NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  unit_id INTEGER REFERENCES units(id) ON DELETE SET NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  source TEXT NOT NULL DEFAULT 'form',
  status TEXT NOT NULL DEFAULT 'yeni',
  score TEXT NOT NULL DEFAULT '',
  kvkk INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS videos (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  project_id INTEGER NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
  unit_id INTEGER REFERENCES units(id) ON DELETE SET NULL,
  format TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'kuyrukta',
  file TEXT,
  error TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS demo_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  company TEXT NOT NULL DEFAULT '',
  phone TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL DEFAULT '',
  projects TEXT NOT NULL DEFAULT '',
  message TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_units_project ON units(project_id);
CREATE INDEX IF NOT EXISTS idx_leads_project ON leads(project_id);
`;

/** Eski veritabanlarına yeni sütunları ekler (sütun yoksa). */
function migrate(db: Db) {
  const add = (table: string, col: string, def: string) => {
    const cols = db.prepare(`PRAGMA table_info(${table})`).all() as { name: string }[];
    if (!cols.some((c) => c.name === col)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${def}`);
  };
  add('projects', 'type', "TEXT NOT NULL DEFAULT 'apartman'");
  add('units', 'land_m2', 'REAL NOT NULL DEFAULT 0');
  add('units', 'pool', 'INTEGER NOT NULL DEFAULT 0');
  add('units', 'storeys', 'INTEGER NOT NULL DEFAULT 0');
  add('units', 'pin_x', 'REAL');
  add('units', 'pin_y', 'REAL');
  add('units', 'shape', "TEXT NOT NULL DEFAULT ''");
  add('media', 'unit_id', 'INTEGER');
  add('media', 'category', "TEXT NOT NULL DEFAULT ''");
  add('media', 'hour', 'INTEGER');
  add('videos', 'public', 'INTEGER NOT NULL DEFAULT 0');
}

const DB_FILE = path.join(DATA_DIR, 'proje360.db');
let ready = false;

function prepareDirs() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
  fs.mkdirSync(VIDEO_DIR, { recursive: true });
}

function setup(d: Db) {
  if (ready) return d;
  d.exec(SCHEMA);
  migrate(d);
  ready = true;
  return d;
}

/** Sunucu açılışında çağrılır; sql.js sürücüsü (Node 20 / cPanel) için gereklidir. */
export async function initDb() {
  prepareDirs();
  setup(await initConnection(DB_FILE));
}

export function db(): Db {
  prepareDirs();
  return setup(connection(DB_FILE));
}

type Param = string | number | null;

export function all<T>(sql: string, ...params: Param[]): T[] {
  return db().prepare(sql).all(...params) as T[];
}
export function get<T>(sql: string, ...params: Param[]): T | undefined {
  return db().prepare(sql).get(...params) as T | undefined;
}
export function run(sql: string, ...params: Param[]) {
  const r = db().prepare(sql).run(...params);
  return { id: Number(r.lastInsertRowid), changes: Number(r.changes) };
}

// ---- Types ----
export type Firm = { id: number; slug: string; name: string; logo: string | null; color: string; plan: string; active: number; created_at: string };
export type User = { id: number; firm_id: number | null; email: string; name: string; password_hash: string; role: string };
export type Project = {
  id: number; firm_id: number; slug: string; name: string; tagline: string; description: string;
  city: string; district: string; address: string; parcel: string; lat: number | null; lng: number | null;
  delivery: string; phone: string; whatsapp: string; email: string; currency: string; show_prices: number;
  hero_media_id: number | null; custom_domain: string | null; published: number; views: number; created_at: string; type: string;
};
export type Block = { id: number; project_id: number; name: string; floors: number; pin_x: number | null; pin_y: number | null };
export type Unit = {
  id: number; project_id: number; block_id: number | null; code: string; floor: number; rooms: string;
  gross_m2: number; net_m2: number; facade: string; price: number; status: string; plan_media_id: number | null; views: number; note: string;
  land_m2: number; pool: number; storeys: number; pin_x: number | null; pin_y: number | null; shape: string;
};
export type Media = { id: number; project_id: number; kind: string; file: string; title: string; sort: number; unit_id: number | null; category: string; hour: number | null };

/** Medya türleri: image = proje görseli, plan = kat planı, siteplan = vaziyet planı, pano = 360° fotoğraf */
export const MEDIA_KINDS: Record<string, string> = { image: 'Proje görseli', plan: 'Kat planı', siteplan: 'Vaziyet planı', pano: '360° fotoğraf', stage: 'Yapım aşaması' };
export const MEDIA_CATEGORIES: Record<string, string> = { havadan: 'Havadan', cephe: 'Cephe', bahce: 'Bahçe ve havuz', aksam: 'Akşam', ic: 'İç mekân' };
export const PROJECT_TYPES: Record<string, string> = { apartman: 'Apartman / blok', villa: 'Villa' };
export type Poi = { id: number; project_id: number; name: string; category: string; distance_km: number };
export type Lead = {
  id: number; project_id: number; unit_id: number | null; name: string; phone: string; email: string; message: string;
  source: string; status: string; score: string; kvkk: number; created_at: string;
};
export type Video = { id: number; project_id: number; unit_id: number | null; format: string; status: string; file: string | null; error: string | null; created_at: string; public: number };

export const PLANS: Record<string, { name: string; monthlyUsd: number; projects: number; units: number; removeWatermark: boolean; ai: boolean; unitVideos: boolean }> = {
  baslangic: { name: 'Başlangıç', monthlyUsd: 149, projects: 1, units: 60, removeWatermark: false, ai: false, unitVideos: false },
  pro: { name: 'Pro', monthlyUsd: 349, projects: 3, units: 100000, removeWatermark: false, ai: true, unitVideos: true },
  kurumsal: { name: 'Kurumsal', monthlyUsd: 799, projects: 100000, units: 100000, removeWatermark: true, ai: true, unitVideos: true },
};

export const UNIT_STATUS: Record<string, { label: string; color: string }> = {
  satilik: { label: 'Satılık', color: '#2f9e6e' },
  opsiyonlu: { label: 'Opsiyonlu', color: '#d79b2b' },
  satildi: { label: 'Satıldı', color: '#b64a4a' },
};

export const LEAD_STATUS = ['yeni', 'aranacak', 'randevu', 'teklif', 'opsiyon', 'satis', 'kayip'] as const;
export const LEAD_STATUS_LABEL: Record<string, string> = {
  yeni: 'Yeni', aranacak: 'Aranacak', randevu: 'Randevu', teklif: 'Teklif', opsiyon: 'Opsiyon', satis: 'Satış', kayip: 'Kayıp',
};

export function slugify(s: string): string {
  const map: Record<string, string> = { ç: 'c', ğ: 'g', ı: 'i', ö: 'o', ş: 's', ü: 'u', Ç: 'c', Ğ: 'g', İ: 'i', Ö: 'o', Ş: 's', Ü: 'u' };
  return s
    .split('')
    .map((c) => map[c] ?? c)
    .join('')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'proje';
}

export function formatPrice(v: number, currency = 'TRY'): string {
  if (!v) return 'Fiyat sorunuz';
  return new Intl.NumberFormat('tr-TR', { style: 'currency', currency, maximumFractionDigits: 0 }).format(v);
}

export function mediaUrl(file: string | null | undefined): string {
  return file ? `/media/${file}` : '';
}
