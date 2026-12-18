import { getDeviceProfile } from './deviceEngine.js';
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

export async function downloadVideo4K(url, workDir, cookiesPath, opts = {}) {
  const rec = getDeviceProfile().recommendedMedia;
  const maxH = Number(opts.maxHeight) || rec.maxHeight || 1080;
  const maxFps = Number(opts.maxFps) || rec.maxFps || 60;
  const baseName = `video_${maxH}p`;
  const outputTemplate = path.join(workDir, `${baseName}.%(ext)s`);
  const formatSelector =
    `bestvideo[height<=${maxH}][fps<=${maxFps}][ext=mp4]+bestaudio[ext=m4a]/` +
    `bestvideo[height<=${maxH}][fps<=${maxFps}]+bestaudio/` +
    `best[height<=${maxH}][ext=mp4]/best[height<=${maxH}]/best`;

  const args = [
    ...buildBaseArgs(cookiesPath),
    '-f', formatSelector,
    '--merge-output-format', 'mp4',
    '--remux-video', 'mp4',
    '-o', outputTemplate,
    url
  ];

  await execFileAsync('yt-dlp', args, { maxBuffer: 50 * 1024 * 1024 });

  const mp4Path = path.join(workDir, `${baseName}.mp4`);
  if (fs.existsSync(mp4Path)) return mp4Path;

  const fallback = fs.readdirSync(workDir).find((f) => f.startsWith(baseName + '.'));
  return fallback ? path.join(workDir, fallback) : null;
}

export async function downloadAudioOnlyMP3(url, workDir, cookiesPath, opts = {}) {
  const rec = getDeviceProfile().recommendedMedia;
  const br = Number(opts.mp3Bitrate) || rec.mp3Bitrate || 192;
  const baseName = `audio_${br}kbps`;
  const outputTemplate = path.join(workDir, `${baseName}.%(ext)s`);
  const args = [
    ...buildBaseArgs(cookiesPath),
    '-x',
    '--audio-format', 'mp3',
    '--audio-quality', `${br}K`,
    '-o', outputTemplate,
    url
  ];

  await execFileAsync('yt-dlp', args, { maxBuffer: 30 * 1024 * 1024 });
  const mp3Path = path.join(workDir, `${baseName}.mp3`);
  return fs.existsSync(mp3Path) ? mp3Path : null;
}

export async function extractAudioMP3(videoPath, workDir, opts = {}) {
  const rec = getDeviceProfile().recommendedMedia;
  const br = Number(opts.mp3Bitrate) || rec.mp3Bitrate || 192;
  const mp3Path = path.join(workDir, `audio_${br}kbps.mp3`);
  const args = [
    '-y',
    '-i', videoPath,
    '-vn',
    '-acodec', 'libmp3lame',
    '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11',
    '-b:a', `${br}k`,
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


// === v15.0.0 PURE-JS NPM DOWNLOADER, SEARCH & METADATA PLUGINS ===
export async function searchYoutube(query, limit = 8) {
  const yts = (await import('yt-search')).default;
  const res = await yts(String(query || '').trim());
  return (res.videos || []).slice(0, limit).map((v) => ({
    videoId: v.videoId,
    title: v.title,
    url: v.url,
    timestamp: v.timestamp,
    seconds: v.seconds,
    views: v.views,
    author: v.author?.name || 'Unknown',
    thumbnail: v.thumbnail
  }));
}

export async function downloadWithYtdlCore(url, workDir, mode = 'mp4') {
  const ytdl = (await import('@distube/ytdl-core')).default;
  const outName = mode === 'mp3' ? 'audio_ytdl.webm' : 'video_ytdl.mp4';
  const outPath = path.join(workDir, outName);
  const filter = mode === 'mp3' ? 'audioonly' : 'audioandvideo';
  await new Promise((resolve, reject) => {
    const stream = ytdl(url, { filter, quality: mode === 'mp3' ? 'highestaudio' : 'highest' });
    const ws = fs.createWriteStream(outPath);
    stream.on('error', reject);
    ws.on('error', reject);
    ws.on('finish', resolve);
    stream.pipe(ws);
  });
  return outPath;
}

export async function inspectMediaMetadata(filePath) {
  const { parseFile } = await import('music-metadata');
  const meta = await parseFile(filePath);
  return {
    container: meta.format.container || null,
    codec: meta.format.codec || null,
    bitrate: meta.format.bitrate || null,
    durationSec: meta.format.duration || null,
    sampleRate: meta.format.sampleRate || null,
    title: meta.common.title || null,
    artist: meta.common.artist || null
  };
}

export async function scrapeUrlMeta(url) {
  const axios = (await import('axios')).default;
  const cheerio = await import('cheerio');
  const { data } = await axios.get(url, {
    timeout: 8000,
    headers: { 'User-Agent': 'Mozilla/5.0 (compatible; ClipForgeStudio/8.2)' }
  });
  const $ = cheerio.load(data);
  return {
    title: $('meta[property="og:title"]').attr('content') || $('title').text().trim() || 'Untitled',
    description: $('meta[property="og:description"]').attr('content') || $('meta[name="description"]').attr('content') || '',
    image: $('meta[property="og:image"]').attr('content') || ''
  };
}

export async function searchAllPlatforms(query, platform = 'all', limit = 10) {
  const q = String(query || '').trim();
  const p = String(platform || 'all').toLowerCase();
  const results = [];

  if (p === 'all' || p === 'youtube') {
    try {
      const ytItems = await searchYoutube(q, p === 'youtube' ? limit : Math.min(5, limit));
      for (const v of ytItems) {
        results.push({ ...v, platform: 'YouTube' });
      }
    } catch {}
  }

  const siteMap = {
    tiktok: { label: 'TikTok', filter: 'site:tiktok.com' },
    instagram: { label: 'Instagram', filter: 'site:instagram.com/reel OR site:instagram.com/p' },
    facebook: { label: 'Facebook', filter: 'site:facebook.com/watch OR site:facebook.com/reel' },
    soundcloud: { label: 'SoundCloud', filter: 'site:soundcloud.com' }
  };

  const targets = p === 'all' ? ['tiktok', 'instagram', 'facebook', 'soundcloud'] : (siteMap[p] ? [p] : []);
  if (targets.length) {
    try {
      const axios = (await import('axios')).default;
      const cheerio = await import('cheerio');
      for (const key of targets) {
        const cfg = siteMap[key];
        try {
          const { data } = await axios.get('https://html.duckduckgo.com/html/', {
            params: { q: `${q} ${cfg.filter}` },
            timeout: 7000,
            headers: { 'User-Agent': 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 Chrome/124.0 Mobile Safari/537.36' }
          });
          const $ = cheerio.load(data);
          let added = 0;
          $('a.result__a').each((_, el) => {
            if (added >= (p === 'all' ? 2 : limit)) return false;
            const title = $(el).text().trim();
            let href = $(el).attr('href') || '';
            const m = href.match(/uddg=([^&]+)/);
            if (m) href = decodeURIComponent(m[1]);
            if (href && /^https?:\/\//i.test(href)) {
              results.push({
                videoId: `${key}_${added}`,
                title: title || `${cfg.label} Result`,
                url: href,
                timestamp: 'Social',
                seconds: 0,
                views: 50000,
                author: cfg.label,
                platform: cfg.label
              });
              added++;
            }
          });
        } catch {}
      }
    } catch {}
  }

  return results.slice(0, limit);
}
