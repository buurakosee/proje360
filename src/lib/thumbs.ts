import 'server-only';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { UPLOAD_DIR } from './db';
import { ffmpegPath } from './ffmpeg';

/** 360° fotoğraftan düz açılı küçük önizleme üretir: <dosya>.thumb.jpg */
export function makePanoThumb(rel: string) {
  const src = path.join(UPLOAD_DIR, rel);
  const out = `${src}.thumb.jpg`;
  if (fs.existsSync(out)) return;
  spawnSync(ffmpegPath(), ['-v', 'error', '-y', '-i', src, '-vf', 'v360=e:flat:h_fov=110:v_fov=70:w=320:h=200', '-q:v', '5', out]);
}

export function thumbUrl(rel: string) {
  return fs.existsSync(path.join(UPLOAD_DIR, `${rel}.thumb.jpg`)) ? `/media/${rel}.thumb.jpg` : `/media/${rel}`;
}
