import 'server-only';
import fs from 'node:fs';

/**
 * İki sürücülü SQLite katmanı:
 *  - Node 22.13+ (VPS, Docker, Codespaces): yerleşik `node:sqlite` (hızlı, dosyaya doğrudan yazar)
 *  - Node 20 (cPanel Node.js uygulaması): `sql.js` (WebAssembly; veritabanı bellekte tutulur, her yazmadan sonra dosyaya kaydedilir)
 * sql.js ile aynı veritabanına birden fazla işlem yazmamalıdır: cPanel'de uygulama tek işlemle çalıştırılmalıdır.
 */
export type RunResult = { lastInsertRowid: number; changes: number };
export type Stmt = { all(...p: unknown[]): unknown[]; get(...p: unknown[]): unknown; run(...p: unknown[]): RunResult };
export type Db = { exec(sql: string): void; prepare(sql: string): Stmt; driver: 'node:sqlite' | 'sql.js' };

type NodeSqlite = { DatabaseSync: new (file: string) => { exec(s: string): void; prepare(s: string): { all(...p: unknown[]): unknown[]; get(...p: unknown[]): unknown; run(...p: unknown[]): { lastInsertRowid: number | bigint; changes: number | bigint } } } };

function nodeSqlite(): NodeSqlite | undefined {
  if (process.env.SQLITE_DRIVER === 'sqljs') return undefined;
  try {
    const getBuiltin = (process as unknown as { getBuiltinModule?: (n: string) => unknown }).getBuiltinModule;
    return getBuiltin?.('node:sqlite') as NodeSqlite | undefined;
  } catch {
    return undefined;
  }
}

function openNodeSqlite(mod: NodeSqlite, file: string): Db {
  const db = new mod.DatabaseSync(file);
  db.exec('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;');
  return {
    driver: 'node:sqlite',
    exec: (sql) => db.exec(sql),
    prepare(sql) {
      const st = db.prepare(sql);
      return {
        all: (...p) => st.all(...p),
        get: (...p) => st.get(...p),
        run: (...p) => {
          const r = st.run(...p);
          return { lastInsertRowid: Number(r.lastInsertRowid), changes: Number(r.changes) };
        },
      };
    },
  };
}

type SqlJsDatabase = {
  exec(sql: string, params?: unknown[]): { values: unknown[][] }[];
  run(sql: string, params?: unknown[]): void;
  prepare(sql: string): { bind(p: unknown[]): void; step(): boolean; getAsObject(): Record<string, unknown>; free(): void };
  getRowsModified(): number;
  export(): Uint8Array;
};

async function openSqlJs(file: string): Promise<Db> {
  type Init = () => Promise<{ Database: new (data?: Uint8Array) => SqlJsDatabase }>;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const mod: any = await import('sql.js');
  const init: Init = typeof mod === 'function' ? mod : typeof mod.default === 'function' ? mod.default : mod.default.default;
  const SQL = await init();
  const db = new SQL.Database(fs.existsSync(file) ? fs.readFileSync(file) : undefined);
  db.run('PRAGMA foreign_keys = ON;');

  let timer: ReturnType<typeof setTimeout> | undefined;
  const flush = () => {
    timer = undefined;
    const tmp = `${file}.tmp`;
    fs.writeFileSync(tmp, db.export());
    fs.renameSync(tmp, file);
    db.run('PRAGMA foreign_keys = ON;'); // export ayarları sıfırlar
  };
  const save = () => {
    if (!timer) timer = setTimeout(flush, 150);
  };
  process.once('exit', () => timer && flush());
  process.once('SIGTERM', () => {
    if (timer) flush();
    process.exit(0);
  });

  const norm = (p: unknown[]) => p.map((v) => (v === undefined ? null : typeof v === 'boolean' ? Number(v) : v));
  return {
    driver: 'sql.js',
    exec(sql) {
      db.exec(sql);
      save();
    },
    prepare(sql) {
      const rows = (p: unknown[]) => {
        const st = db.prepare(sql);
        try {
          st.bind(norm(p));
          const out: Record<string, unknown>[] = [];
          while (st.step()) out.push(st.getAsObject());
          return out;
        } finally {
          st.free();
        }
      };
      return {
        all: (...p) => rows(p),
        get: (...p) => rows(p)[0],
        run: (...p) => {
          db.run(sql, norm(p));
          const changes = db.getRowsModified();
          const id = Number(db.exec('SELECT last_insert_rowid()')[0]?.values[0]?.[0] ?? 0);
          save();
          return { lastInsertRowid: id, changes };
        },
      };
    },
  };
}

declare global {
  // eslint-disable-next-line no-var
  var __p360conn: Db | undefined;
  // eslint-disable-next-line no-var
  var __p360init: Promise<Db> | undefined;
}

/** Sunucu açılırken bir kez çağrılır (instrumentation.ts). node:sqlite varsa anında, yoksa sql.js yüklenince hazır olur. */
export function initConnection(file: string): Promise<Db> {
  if (globalThis.__p360conn) return Promise.resolve(globalThis.__p360conn);
  if (!globalThis.__p360init) {
    const mod = nodeSqlite();
    globalThis.__p360init = (mod ? Promise.resolve(openNodeSqlite(mod, file)) : openSqlJs(file)).then((d) => (globalThis.__p360conn = d));
  }
  return globalThis.__p360init;
}

export function connection(file: string): Db {
  if (globalThis.__p360conn) return globalThis.__p360conn;
  const mod = nodeSqlite();
  if (mod) return (globalThis.__p360conn = openNodeSqlite(mod, file));
  throw new Error('Veritabanı henüz hazır değil (sql.js yükleniyor). Sunucu açılışında initDb() çağrılmalı.');
}
