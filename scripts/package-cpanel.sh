#!/usr/bin/env bash
# cPanel "Setup Node.js App" için yüklemeye hazır paket üretir: dist/proje360-cpanel.zip
# Kullanım: bash scripts/package-cpanel.sh
set -euo pipefail
cd "$(dirname "$0")/.."
NEXT_TELEMETRY_DISABLED=1 npx next build
OUT=dist/cpanel
rm -rf dist && mkdir -p "$OUT"
cp -r .next/standalone/. "$OUT/"
cp -r .next/static "$OUT/.next/static"
cp -r public assets "$OUT/"
# cPanel node_modules klasörünü kendisi yönetir; hazır modülleri ayrı klasöre taşı
mv "$OUT/node_modules" "$OUT/vendor_modules"
rm -rf "$OUT/vendor_modules/typescript"
cat > "$OUT/package.json" <<'JSON'
{ "name": "proje360", "version": "1.0.0", "private": true, "main": "app.js", "scripts": { "start": "node app.js" } }
JSON
cat > "$OUT/app.js" <<'JS'
// cPanel / Passenger başlangıç dosyası
const path = require('path');
const fs = require('fs');
process.chdir(__dirname);
// .env dosyası varsa oku (cPanel ortam değişkenleri önceliklidir)
const envFile = path.join(__dirname, '.env');
if (fs.existsSync(envFile)) {
  for (const line of fs.readFileSync(envFile, 'utf8').split(/\r?\n/)) {
    const m = /^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/.exec(line);
    if (m && !(m[1] in process.env)) process.env[m[1]] = m[2].replace(/^["']|["']$/g, '');
  }
}
process.env.NODE_ENV = 'production';
process.env.DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
// Hazır modülleri vendor_modules klasöründen yükle
process.env.NODE_PATH = path.join(__dirname, 'vendor_modules') + (process.env.NODE_PATH ? path.delimiter + process.env.NODE_PATH : '');
require('module').Module._initPaths();
try { fs.chmodSync(path.join(__dirname, 'vendor_modules/ffmpeg-static/ffmpeg'), 0o755); } catch {}
delete process.env.HOSTNAME;
require('./server.js');
JS
cp .env.example "$OUT/.env.example"
cat > "$OUT/KURULUM.txt" <<'TXT'
proje360 · cPanel kurulumu
1) Bu zip'i cPanel Dosya Yöneticisi ile uygulama klasörüne (ör. proje360) yükleyip çıkarın.
2) cPanel > Setup Node.js App > Create Application:
   Node.js version: 20.19.4 · Application mode: Production
   Application root: proje360 · Application URL: alan adınız veya alt alan adı
   Application startup file: app.js
3) "Run NPM Install" ÇALIŞTIRMAYIN: gerekli her şey pakette (vendor_modules).
4) Environment variables: ADMIN_EMAIL, ADMIN_PASSWORD, BASE_DOMAIN, APP_URL (isteğe bağlı: ANTHROPIC_API_KEY, DEMO_SEED=0)
5) Save > Restart. Adresi açın. Panel: /giris
Not: Uygulama tek işlemle çalışmalıdır (veritabanı dosyası tek yazıcı ister).
TXT
(cd dist && python3 -c "
import os, zipfile
z = zipfile.ZipFile('proje360-cpanel.zip', 'w', zipfile.ZIP_DEFLATED)
for root, dirs, files in os.walk('cpanel'):
    for f in files:
        full = os.path.join(root, f)
        info = zipfile.ZipInfo.from_file(full, os.path.relpath(full, 'cpanel'))
        with open(full, 'rb') as fh:
            z.writestr(info, fh.read(), zipfile.ZIP_DEFLATED)
z.close()
")
ls -lh dist/proje360-cpanel.zip
