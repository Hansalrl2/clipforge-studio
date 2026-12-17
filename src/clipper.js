/**
 * ============================================================================
 *  CLIPFORGE STUDIO (v6.2.0)
 *  Author  : Hansalrl2
 *  Repo    : https://github.com/Hansalrl2/clipforge-studio
 *  Socials : YT/TikTok @xihanzalidclip | SnackVideo @xihanzalid | IG @yoyocnkg
 *  License : AGPL-3.0-only | Copyright (C) 2026 Hansalrl2
 * ============================================================================
 */
import { execFile } from 'child_process';
import { promisify } from 'util';
import fs from 'fs';
import path from 'path';

const execFileAsync = promisify(execFile);

/**
 * Potong 1 klip berdasarkan timestamp awal & durasi (detik).
 * Mendukung mode 'original' (stream-copy super cepat, ramah HP kentang)
 * atau '9:16' (center crop otomatis untuk TikTok / Reels / YouTube Shorts).
 */
export async function createSingleClip(videoPath, workDir, { startTime = '00:00:00', durationSec = 30, aspect = 'original' }) {
  const clipsDir = path.join(workDir, 'clips');
  fs.mkdirSync(clipsDir, { recursive: true });
  const outName = aspect === '9:16' ? 'clip_shorts_9x16.mp4' : 'clip_original.mp4';
  const outPath = path.join(clipsDir, outName);

  const args = ['-y', '-ss', String(startTime), '-i', videoPath, '-t', String(durationSec)];

  if (aspect === '9:16') {
    args.push(
      '-vf', 'crop=ih*9/16:ih,scale=720:1280',
      '-c:v', 'libx264',
      '-preset', 'veryfast',
      '-crf', '23',
      '-c:a', 'aac',
      '-b:a', '128k',
      '-movflags', '+faststart',
      outPath
    );
  } else {
    args.push('-c', 'copy', '-movflags', '+faststart', outPath);
  }

  await execFileAsync('ffmpeg', args, { maxBuffer: 30 * 1024 * 1024 });
  return fs.existsSync(outPath) ? [outPath] : [];
}

/**
 * Auto-Split Multi-Part (seperti mode Part / Short Factory):
 * Membagi video panjang menjadi beberapa part berdurasi sama (misal 30s atau 60s)
 * memakai stream-copy agar super cepat di semua HP Android.
 */
export async function autoSplitParts(videoPath, workDir, segmentSeconds = 45, maxParts = 10) {
  const clipsDir = path.join(workDir, 'clips');
  fs.mkdirSync(clipsDir, { recursive: true });
  const pattern = path.join(clipsDir, 'part_%02d.mp4');

  const args = [
    '-y',
    '-i', videoPath,
    '-c', 'copy',
    '-map', '0',
    '-segment_time', String(segmentSeconds),
    '-f', 'segment',
    '-reset_timestamps', '1',
    pattern
  ];

  await execFileAsync('ffmpeg', args, { maxBuffer: 30 * 1024 * 1024 });

  const parts = fs
    .readdirSync(clipsDir)
    .filter((f) => f.startsWith('part_') && f.endsWith('.mp4'))
    .sort();

  // Batasi jumlah part jika terlalu banyak agar penyimpanan HP tetap lega
  if (parts.length > maxParts) {
    for (const extra of parts.slice(maxParts)) {
      fs.unlinkSync(path.join(clipsDir, extra));
    }
  }

  return parts.slice(0, maxParts).map((f) => path.join(clipsDir, f));
}

/**
 * Konversi cuplikan video menjadi Animated GIF HD (palettegen + paletteuse)
 * untuk stiker, preview, atau konten reaksi.
 */
export async function createAnimatedGif(videoPath, workDir, { startTime = '00:00:05', durationSec = 6, width = 480, fps = 15 } = {}) {
  const clipsDir = path.join(workDir, 'clips');
  fs.mkdirSync(clipsDir, { recursive: true });
  const outPath = path.join(clipsDir, 'clip_animated.gif');
  const dur = Math.min(15, Math.max(2, Number(durationSec) || 6));

  const filter = `fps=${fps},scale=${width}:-1:flags=lanczos,split[s0][s1];[s0]palettegen[p];[s1][p]paletteuse`;
  const args = [
    '-y',
    '-ss', String(startTime),
    '-t', String(dur),
    '-i', videoPath,
    '-vf', filter,
    '-loop', '0',
    outPath
  ];

  await execFileAsync('ffmpeg', args, { maxBuffer: 30 * 1024 * 1024 });
  return fs.existsSync(outPath) ? [outPath] : [];
}

/**
 * Opsional: Campurkan musik latar MP3 (dari config/bgm.mp3) ke hasil klip
 * dengan volume seimbang (18% BGM) agar suara asli video tetap jelas.
 */
export async function mixBackgroundMusic(clipPath, bgmPath) {
  if (!bgmPath || !fs.existsSync(bgmPath)) return clipPath;
  const dir = path.dirname(clipPath);
  const base = path.basename(clipPath, '.mp4');
  const outPath = path.join(dir, `${base}_bgm.mp4`);

  const args = [
    '-y',
    '-i', clipPath,
    '-stream_loop', '-1',
    '-i', bgmPath,
    '-filter_complex', '[0:a]volume=1.0[a0];[1:a]volume=0.18[a1];[a0][a1]amix=inputs=2:duration=first:dropout_transition=2[aout]',
    '-map', '0:v',
    '-map', '[aout]',
    '-c:v', 'copy',
    '-c:a', 'aac',
    '-b:a', '192k',
    '-shortest',
    outPath
  ];
  try {
    await execFileAsync('ffmpeg', args, { maxBuffer: 30 * 1024 * 1024 });
    return fs.existsSync(outPath) ? outPath : clipPath;
  } catch {
    return clipPath;
  }
}
