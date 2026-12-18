import 'server-only';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';

let cached: string | undefined;

/** Kullanılacak FFmpeg: FFMPEG_PATH > sistemde kurulu ffmpeg > pakete gömülü ffmpeg-static (cPanel). */
export function ffmpegPath(): string {
  if (cached) return cached;
  if (process.env.FFMPEG_PATH) return (cached = process.env.FFMPEG_PATH);
  if (spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' }).status === 0) return (cached = 'ffmpeg');
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const p = require('ffmpeg-static') as string;
    if (p && fs.existsSync(p)) {
      try { fs.chmodSync(p, 0o755); } catch {}
      return (cached = p);
    }
  } catch {}
  return (cached = 'ffmpeg');
}
