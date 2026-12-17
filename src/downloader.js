/**
 * ============================================================================
 *  CLIPFORGE STUDIO (v8.1.0)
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
import { cleanSubtitleToPlainText } from './utils.js';

const execFileAsync = promisify(execFile);

function buildBaseArgs(cookiesPath) {
  const args = [
    '--no-playlist',
    '--no-warnings',
    '--concurrent-fragments', '4',
    '--retries', '5',
    '--fragment-retries', '5'
  ];
  if (cookiesPath) {
    args.push('--cookies', cookiesPath);
  }
  return args;
}

export async function fetchMetadata(url, cookiesPath) {
  const args = [
    ...buildBaseArgs(cookiesPath),
    '--dump-single-json',
    '--skip-download',
    url
  ];

  const { stdout } = await execFileAsync('yt-dlp', args, { maxBuffer: 50 * 1024 * 1024 });
  const data = JSON.parse(stdout);

  return {
    id: data.id || 'unknown',
    title: data.title || 'Untitled Video',
    uploader: data.uploader || data.channel || 'Unknown Creator',
    duration: data.duration_string || `${data.duration || 0}s`,
    durationSec: Number(data.duration || 0),
    description: data.description || '',
    webpage_url: data.webpage_url || url,
    extractor: data.extractor_key || 'Generic',
    width: data.width || null,
    height: data.height || null
  };
}

export async function downloadVideo4K(url, workDir, cookiesPath) {
  const outputTemplate = path.join(workDir, 'video_4k.%(ext)s');
  const formatSelector =
    'bestvideo[height<=2160][ext=mp4]+bestaudio[ext=m4a]/' +
    'bestvideo[height<=2160]+bestaudio/' +
    'best[height<=2160][ext=mp4]/best';

  const args = [
    ...buildBaseArgs(cookiesPath),
    '-f', formatSelector,
    '--merge-output-format', 'mp4',
    '--remux-video', 'mp4',
    '-o', outputTemplate,
    url
  ];

  await execFileAsync('yt-dlp', args, { maxBuffer: 50 * 1024 * 1024 });

  const mp4Path = path.join(workDir, 'video_4k.mp4');
  if (fs.existsSync(mp4Path)) return mp4Path;

  const fallback = fs.readdirSync(workDir).find((f) => f.startsWith('video_4k.'));
  return fallback ? path.join(workDir, fallback) : null;
}

export async function downloadAudioOnlyMP3(url, workDir, cookiesPath) {
  const outputTemplate = path.join(workDir, 'audio_320kbps.%(ext)s');
  const args = [
    ...buildBaseArgs(cookiesPath),
    '-x',
    '--audio-format', 'mp3',
    '--audio-quality', '0',
    '-o', outputTemplate,
    url
  ];

  await execFileAsync('yt-dlp', args, { maxBuffer: 30 * 1024 * 1024 });
  const mp3Path = path.join(workDir, 'audio_320kbps.mp3');
  return fs.existsSync(mp3Path) ? mp3Path : null;
}

export async function extractAudioMP3(videoPath, workDir) {
  const mp3Path = path.join(workDir, 'audio_320kbps.mp3');
  const args = [
    '-y',
    '-i', videoPath,
    '-vn',
    '-acodec', 'libmp3lame',
    '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11',
    '-b:a', '320k',
    '-ar', '44100',
    mp3Path
  ];
  await execFileAsync('ffmpeg', args, { maxBuffer: 20 * 1024 * 1024 });
  return fs.existsSync(mp3Path) ? mp3Path : null;
}

export async function downloadSubtitles(url, workDir, cookiesPath) {
  const subTemplate = path.join(workDir, 'subtitle');
  const args = [
    ...buildBaseArgs(cookiesPath),
    '--skip-download',
    '--write-subs',
    '--write-auto-subs',
    '--sub-langs', 'id,id-orig,en',
    '--convert-subs', 'srt',
    '-o', subTemplate,
    url
  ];

  try {
    await execFileAsync('yt-dlp', args, { maxBuffer: 20 * 1024 * 1024 });
  } catch {
    // Platform without native subtitle tracks
  }

  const files = fs.readdirSync(workDir).filter((f) => f.endsWith('.srt') || f.endsWith('.vtt'));
  if (files.length === 0) {
    return { srtPath: null, language: null, plainText: '' };
  }

  const idFile = files.find((f) => /\.id(\.|-)/i.test(f));
  const chosen = idFile || files[0];
  const fullPath = path.join(workDir, chosen);
  const raw = fs.readFileSync(fullPath, 'utf-8');
  const plainText = cleanSubtitleToPlainText(raw);

  const stdPath = path.join(workDir, idFile ? 'subtitle_id.srt' : 'subtitle_source.srt');
  if (fullPath !== stdPath) {
    fs.copyFileSync(fullPath, stdPath);
  }

  return {
    srtPath: stdPath,
    language: idFile ? 'id' : 'other',
    plainText
  };
}

export async function downloadThumbnail(url, workDir, cookiesPath) {
  const thumbTemplate = path.join(workDir, 'thumbnail_4k');
  const args = [
    ...buildBaseArgs(cookiesPath),
    '--skip-download',
    '--write-thumbnail',
    '--convert-thumbnails', 'jpg',
    '-o', thumbTemplate,
    url
  ];
  try {
    await execFileAsync('yt-dlp', args, { maxBuffer: 20 * 1024 * 1024 });
  } catch {
    return null;
  }
  const found = fs.readdirSync(workDir).find((f) => f.startsWith('thumbnail_4k') && (f.endsWith('.jpg') || f.endsWith('.png')));
  return found ? path.join(workDir, found) : null;
}
