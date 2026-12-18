/**
 * ============================================================================
 *  CLIPFORGE STUDIO (v15.0.0)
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


// === v15.0.0 CLIPFORGE PRO NATIVE ENGINES (MANUAL RANGES, LOOP STUDIO, GAMING 9:16) ===
function hmsToSeconds(str) {
  const parts = String(str || '0').trim().split(':').map(Number);
  if (parts.some(Number.isNaN)) return 0;
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  if (parts.length === 2) return parts[0] * 60 + parts[1];
  return parts[0] || 0;
}

export function parseManualRanges(rawText) {
  const lines = String(rawText || '').split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  const ranges = [];
  for (const line of lines) {
    const m = line.match(/^(?:(.+?):\s*)?(\d{1,2}:\d{2}(?::\d{2})?)\s*-\s*(\d{1,2}:\d{2}(?::\d{2})?)$/);
    if (!m) continue;
    const title = (m[1] || `Clip_${ranges.length + 1}`).trim();
    const startSec = hmsToSeconds(m[2]);
    const endSec = hmsToSeconds(m[3]);
    if (endSec > startSec) {
      ranges.push({ title, startTime: m[2], durationSec: endSec - startSec });
    }
  }
  return ranges;
}

export async function cutManualRanges(videoPath, workDir, rawText, aspect = '9:16') {
  const ranges = parseManualRanges(rawText);
  const outputs = [];
  for (let i = 0; i < ranges.length; i++) {
    const r = ranges[i];
    const out = await createSingleClip(videoPath, workDir, {
      startTime: r.startTime,
      durationSec: r.durationSec,
      aspect
    });
    outputs.push({ title: r.title, file: out, durationSec: r.durationSec });
  }
  return outputs;
}

export async function createLoopClip(videoPath, workDir, { startTime = '00:00:05', clipDurationSec = 4, targetDurationSec = 30, aspect = '9:16' } = {}) {
  const segPath = path.join(workDir, `loop_seg_${Date.now()}.mp4`);
  const outPath = path.join(workDir, `loop_${targetDurationSec}s_${Date.now()}.mp4`);
  const vf = aspect === '9:16' ? 'scale=-2:1080,crop=608:1080' : 'scale=-2:1080';
  await runCmd('ffmpeg', ['-y', '-ss', String(startTime), '-i', videoPath, '-t', String(Math.max(1, Number(clipDurationSec) || 4)), '-vf', vf, '-c:v', 'libx264', '-preset', 'veryfast', '-c:a', 'aac', segPath]);
  await runCmd('ffmpeg', ['-y', '-stream_loop', '-1', '-i', segPath, '-t', String(Math.min(180, Math.max(5, Number(targetDurationSec) || 30))), '-c', 'copy', outPath]);
  try { fs.unlinkSync(segPath); } catch {}
  return outPath;
}

export async function createGamingSplitClip(videoPath, workDir, { startTime = '00:00:00', durationSec = 45 } = {}) {
  const outPath = path.join(workDir, `gaming_9x16_${Date.now()}.mp4`);
  const fc = '[0:v]split=2[top][bot];[top]scale=1080:1240:force_original_aspect_ratio=increase,crop=1080:1240[t];[bot]crop=iw*0.42:ih*0.42:iw*0.58:ih*0.58,scale=1080:680:force_original_aspect_ratio=increase,crop=1080:680[b];[t][b]vstack=inputs=2[v]';
  await runCmd('ffmpeg', ['-y', '-ss', String(startTime), '-i', videoPath, '-t', String(Number(durationSec) || 45), '-filter_complex', fc, '-map', '[v]', '-map', '0:a?', '-c:v', 'libx264', '-preset', 'veryfast', '-c:a', 'aac', outPath]);
  return outPath;
}
