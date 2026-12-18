/**
 * ============================================================================
 *  CLIPFORGE STUDIO v17.0.0 — Viral WhatsApp & WA Business Sticker Audio
 *  + Importable .wastickers Package Builder (Global & Indonesia Compatible)
 *  Author  : Hansalrl2
 *  Repo    : https://github.com/Hansalrl2/clipforge-studio
 *  License : AGPL-3.0-only | Copyright (C) 2026 Hansalrl2
 * ============================================================================
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { execFileSync } from 'child_process';
import archiver from 'archiver';
import sanitize from 'sanitize-filename';

const STICKER_ROOT = path.join(os.homedir(), '.clipforge-studio-data', 'wa-stickers');

function ensureStickerDirs() {
  fs.mkdirSync(STICKER_ROOT, { recursive: true });
}

function escapeDrawtext(text) {
  return String(text || 'ClipForge')
    .replace(/\\/g, '\\\\')
    .replace(/:/g, '\\:')
    .replace(/'/g, "\\'")
    .replace(/%/g, '\\%')
    .slice(0, 48);
}

const SOUND_PRESETS = {
  vine_boom: 'sine=f=65:d=1.2,afade=t=out:st=0.2:d=1.0,volume=2.2',
  bruh_bass: 'sine=f=110:d=0.9,asetrate=44100*0.8,aresample=44100,afade=t=out:st=0.2:d=0.7',
  notif_lucu: 'sine=f=880:d=0.18,apad=pad_dur=0.08,volume=1.5',
  ketawa_viral: 'sine=f=520:d=0.6,tremolo=f=9:d=0.8,afade=t=out:st=0.1:d=0.5',
  phonk_drop: 'sine=f=55:d=1.4,aecho=0.8:0.88:60:0.4,afade=t=out:st=0.4:d=1.0'
};

export function listWaStickerPacks() {
  ensureStickerDirs();
  const files = fs.readdirSync(STICKER_ROOT)
    .filter((f) => f.endsWith('.wastickers') || f.endsWith('.webp') || f.endsWith('.ogg') || f.endsWith('.mp3'))
    .map((name) => {
      const full = path.join(STICKER_ROOT, name);
      const st = fs.statSync(full);
      return {
        name,
        sizeKB: Math.round((st.size / 1024) * 10) / 10,
        createdAt: st.mtime.toISOString(),
        downloadUrl: `/api/wa-sticker/download/${encodeURIComponent(name)}`
      };
    })
    .sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1));
  return { ok: true, dir: STICKER_ROOT, count: files.length, files: files.slice(0, 40) };
}

export function resolveStickerFile(filename = '') {
  ensureStickerDirs();
  const safe = path.basename(String(filename || ''));
  const full = path.join(STICKER_ROOT, safe);
  if (!full.startsWith(STICKER_ROOT) || !fs.existsSync(full) || !fs.statSync(full).isFile()) {
    return null;
  }
  return full;
}

/**
 * Generates a 512x512 WhatsApp/WA Business WebP Sticker + 96x96 Tray PNG
 * + companion Viral Audio (.ogg Opus PTT voice note & .mp3)
 * and bundles them into an importable `.wastickers` package!
 */
export async function buildViralWaStickerAudioPack({
  packName = 'ClipForge Viral Audio Pack',
  author = 'Hansalrl2 (@xihanzalidclip)',
  stickerText = 'WKWK VIRAL!',
  bgColor = '#111827',
  accentColor = '#f97316',
  soundPreset = 'vine_boom',
  imageBase64 = '',
  audioBase64 = ''
} = {}) {
  ensureStickerDirs();
  const id = crypto.randomBytes(4).toString('hex').toUpperCase();
  const slug = sanitize(packName || 'ClipForge-Pack').replace(/\s+/g, '_') || 'ClipForge_Pack';
  const workDir = path.join(STICKER_ROOT, `work_${id}`);
  fs.mkdirSync(workDir, { recursive: true });

  const webpPath = path.join(workDir, '01.webp');
  const trayPath = path.join(workDir, 'tray.png');
  const oggPath = path.join(workDir, 'viral_audio_ptt.ogg');
  const mp3Path = path.join(workDir, 'viral_audio.mp3');

  // 1. Build 512x512 WebP Sticker (WhatsApp & WA Business official spec)
  if (imageBase64 && String(imageBase64).includes('base64,')) {
    const raw = String(imageBase64).split('base64,')[1];
    const srcImg = path.join(workDir, 'input_img.png');
    fs.writeFileSync(srcImg, Buffer.from(raw, 'base64'));
    execFileSync('ffmpeg', [
      '-y', '-i', srcImg,
      '-vf', 'scale=512:512:force_original_aspect_ratio=decrease,pad=512:512:(ow-iw)/2:(oh-ih)/2:color=0x00000000',
      '-vcodec', 'libwebp', '-lossless', '0', '-compression_level', '6', '-q:v', '75',
      webpPath
    ], { stdio: 'ignore', timeout: 20000 });
    execFileSync('ffmpeg', [
      '-y', '-i', srcImg,
      '-vf', 'scale=96:96:force_original_aspect_ratio=decrease,pad=96:96:(ow-iw)/2:(oh-ih)/2:color=0x00000000',
      trayPath
    ], { stdio: 'ignore', timeout: 15000 });
  } else {
    const safeColor = /^#[0-9a-fA-F]{6}$/.test(bgColor) ? bgColor.replace('#', '0x') : '0x111827';
    const safeAccent = /^#[0-9a-fA-F]{6}$/.test(accentColor) ? accentColor.replace('#', '0x') : '0xf97316';
    const label = escapeDrawtext(stickerText || 'VIRAL WA!');
    // Try drawtext; fallback to crisp geometric emblem if system has no fontconfig
    try {
      execFileSync('ffmpeg', [
        '-y', '-f', 'lavfi', '-i', `color=c=${safeColor}:s=512x512:d=1`,
        '-vf', `drawbox=x=24:y=24:w=464:h=464:color=${safeAccent}:t=14,drawtext=text='${label}':fontcolor=white:fontsize=44:x=(w-text_w)/2:y=(h-text_h)/2`,
        '-frames:v', '1', '-vcodec', 'libwebp', '-q:v', '80', webpPath
      ], { stdio: 'ignore', timeout: 15000 });
    } catch {
      execFileSync('ffmpeg', [
        '-y', '-f', 'lavfi', '-i', `color=c=${safeColor}:s=512x512:d=1`,
        '-vf', `drawbox=x=24:y=24:w=464:h=464:color=${safeAccent}:t=16,drawbox=x=96:y=200:w=320:h=112:color=${safeAccent}@0.85:t=fill`,
        '-frames:v', '1', '-vcodec', 'libwebp', '-q:v', '80', webpPath
      ], { stdio: 'ignore', timeout: 15000 });
    }
    execFileSync('ffmpeg', [
      '-y', '-i', webpPath, '-vf', 'scale=96:96', trayPath
    ], { stdio: 'ignore', timeout: 15000 });
  }

  // 2. Build Viral Audio Clip (.ogg Opus for WA Voice Note PTT + .mp3)
  if (audioBase64 && String(audioBase64).includes('base64,')) {
    const rawAud = String(audioBase64).split('base64,')[1];
    const srcAud = path.join(workDir, 'input_audio.bin');
    fs.writeFileSync(srcAud, Buffer.from(rawAud, 'base64'));
    execFileSync('ffmpeg', ['-y', '-i', srcAud, '-t', '10', '-c:a', 'libopus', '-b:a', '48k', oggPath], { stdio: 'ignore', timeout: 20000 });
    execFileSync('ffmpeg', ['-y', '-i', srcAud, '-t', '10', '-c:a', 'libmp3lame', '-b:a', '128k', mp3Path], { stdio: 'ignore', timeout: 20000 });
  } else {
    const filter = SOUND_PRESETS[soundPreset] || SOUND_PRESETS.vine_boom;
    execFileSync('ffmpeg', ['-y', '-f', 'lavfi', '-i', filter, '-c:a', 'libopus', '-b:a', '48k', oggPath], { stdio: 'ignore', timeout: 15000 });
    execFileSync('ffmpeg', ['-y', '-f', 'lavfi', '-i', filter, '-c:a', 'libmp3lame', '-b:a', '128k', mp3Path], { stdio: 'ignore', timeout: 15000 });
  }

  // Also save standalone copies for direct 1-tap share
  const standaloneWebp = `${slug}_${id}.webp`;
  const standaloneOgg = `${slug}_${id}_audio.ogg`;
  fs.copyFileSync(webpPath, path.join(STICKER_ROOT, standaloneWebp));
  fs.copyFileSync(oggPath, path.join(STICKER_ROOT, standaloneOgg));

  // 3. Package as universal `.wastickers` archive (WhatsApp & WA Business Global + Indonesia)
  const packFilename = `${slug}_${id}.wastickers`;
  const packFullPath = path.join(STICKER_ROOT, packFilename);

  const metadata = {
    identifier: `clipforge_${id.toLowerCase()}`,
    name: packName,
    publisher: author,
    tray_image_file: 'tray.png',
    image_data_version: '1',
    avoid_cache: false,
    whatsapp_compatible: ['WhatsApp', 'WhatsApp Business', 'Sticker Maker', 'Sticker.ly', 'Wemoji'],
    region_support: 'Global & Indonesia',
    stickers: [
      { image_file: '01.webp', emojis: ['🔥', '😂', '🎵'] }
    ],
    viral_audio_files: [
      'audio/viral_audio_ptt.ogg',
      'audio/viral_audio.mp3'
    ]
  };

  await new Promise((resolve, reject) => {
    const output = fs.createWriteStream(packFullPath);
    const archive = archiver('zip', { zlib: { level: 9 } });
    output.on('close', resolve);
    archive.on('error', reject);
    archive.pipe(output);

    archive.append(`${packName}\n`, { name: 'title.txt' });
    archive.append(`${author}\n`, { name: 'author.txt' });
    archive.append(JSON.stringify(metadata, null, 2), { name: 'contents.json' });
    archive.file(trayPath, { name: 'tray.png' });
    archive.file(webpPath, { name: '01.webp' });
    archive.file(oggPath, { name: 'audio/viral_audio_ptt.ogg' });
    archive.file(mp3Path, { name: 'audio/viral_audio.mp3' });
    archive.finalize();
  });

  fs.rmSync(workDir, { recursive: true, force: true });

  return {
    ok: true,
    packName,
    author,
    packFilename,
    packDownloadUrl: `/api/wa-sticker/download/${encodeURIComponent(packFilename)}`,
    stickerWebpUrl: `/api/wa-sticker/download/${encodeURIComponent(standaloneWebp)}`,
    audioOggUrl: `/api/wa-sticker/download/${encodeURIComponent(standaloneOgg)}`,
    importGuide: 'Tap file .wastickers di HP -> Buka dengan Sticker Maker / Sticker.ly / WhatsApp / WhatsApp Business -> Add to WhatsApp! Kirim stiker WebP bersamaan dengan audio .ogg untuk efek Sticker Audio Viral.'
  };
}
