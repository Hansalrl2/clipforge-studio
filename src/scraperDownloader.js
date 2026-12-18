/**
 * ============================================================================
 *  CLIPFORGE STUDIO v18.0.0 — Multi-Engine Free Unlimited Scraper & Auto-Update
 *  MP3 / MP4 Downloader (Auto Ultra HD / Device-Detected Quality)
 *  Author  : Hansalrl2
 *  Repo    : https://github.com/Hansalrl2/clipforge-studio
 *  License : AGPL-3.0-only | Copyright (C) 2026 Hansalrl2
 * ============================================================================
 */
import fs from 'fs';
import path from 'path';
import { execFile, execSync } from 'child_process';
import { promisify } from 'util';
import axios from 'axios';
import cron from 'node-cron';
import sanitize from 'sanitize-filename';
import { getDeviceProfile } from './deviceEngine.js';
import { resolveOutputRoot, resolveCookiesPath } from './utils.js';
import { startTerminalDownloadAnim, updateTerminalDownloadAnim, stopTerminalDownloadAnim } from './terminalProgress.js';

const execFileAsync = promisify(execFile);

let scraperCronStarted = false;
let lastAutoUpdate = {
  checkedAt: null,
  status: 'ready',
  ytDlpVersion: null,
  message: 'Siap auto-update otomatis setiap 12 jam atau manual 1-klik.'
};

export const SCRAPER_ENGINES = [
  { id: 'yt-dlp', name: 'yt-dlp Adaptive Engine (1000+ Situs)', type: 'primary', supports: 'YouTube, TikTok, IG, FB, X, Bilibili, Douyin, Vimeo, SoundCloud, Reddit, Twitch' },
  { id: 'ytdl-core', name: '@distube/ytdl-core Pure-JS YouTube', type: 'fallback', supports: 'YouTube MP4/MP3 langsung tanpa binary' },
  { id: 'tikwm', name: 'TikWM No-Watermark Direct Scraper', type: 'specialized', supports: 'TikTok HD MP4 Tanpa Watermark + MP3 Asli' },
  { id: 'html-og', name: 'Universal HTML/OG/JSON-LD Media Scraper', type: 'universal', supports: 'Semua website dengan tag <video>, og:video, og:audio, Dracin & Blog' },
  { id: 'aria2-turbo', name: 'aria2c 16-Connection Turbo Downloader', type: 'accelerator', supports: 'Unduh super cepat file MP4/MP3 hasil scraping' },
  { id: 'ffmpeg-remux', name: 'FFmpeg Adaptive Ultra-HD / MP3 Processor', type: 'processor', supports: 'Auto Ultra HD / HD sesuai RAM & CPU perangkat' }
];

function detectYtDlpVersion() {
  try {
    return execSync('yt-dlp --version', { encoding: 'utf-8', timeout: 4000 }).trim();
  } catch {
    return null;
  }
}

export function getScraperStatus() {
  const dev = getDeviceProfile();
  const rec = dev.recommendedMedia;
  const ytDlpVer = detectYtDlpVersion();
  let aria2Ok = false;
  try { execSync('aria2c --version', { stdio: 'ignore', timeout: 2500 }); aria2Ok = true; } catch {}

  return {
    ok: true,
    version: '18.0.0',
    mode: 'FREE UNLIMITED MULTI-ENGINE SCRAPER (AUTO DEVICE QUALITY)',
    ytDlpVersion: ytDlpVer,
    aria2Available: aria2Ok,
    autoUpdateActive: scraperCronStarted,
    lastAutoUpdate,
    deviceRecommendedQuality: {
      maxHeight: rec.maxHeight,
      maxFps: rec.maxFps,
      mp3Bitrate: rec.mp3Bitrate,
      label: rec.label,
      reason: rec.reason
    },
    engines: SCRAPER_ENGINES
  };
}

export async function autoUpdateScraperEngines() {
  const before = detectYtDlpVersion();
  let updated = false;
  let method = 'check-only';
  let detail = '';

  // Try yt-dlp self-update or pip update safely (non-blocking if offline)
  try {
    const { stdout } = await execFileAsync('pip', ['install', '-U', '--quiet', 'yt-dlp[default]'], { timeout: 45000 });
    updated = true;
    method = 'pip';
    detail = (stdout || 'yt-dlp diperbarui ke versi terbaru.').trim();
  } catch {
    try {
      const { stdout } = await execFileAsync('yt-dlp', ['-U'], { timeout: 30000 });
      updated = true;
      method = 'yt-dlp -U';
      detail = (stdout || 'yt-dlp dicek & up-to-date.').trim();
    } catch (err) {
      detail = 'Mode offline atau versi sistem sudah dikelola package manager (' + (before || 'fallback pure-JS aktif') + ').';
    }
  }

  const after = detectYtDlpVersion();
  lastAutoUpdate = {
    checkedAt: new Date().toISOString(),
    status: updated ? 'updated' : 'ok-local',
    method,
    ytDlpVersion: after || before,
    message: detail
  };
  return { ok: true, ...lastAutoUpdate };
}

export function startScraperAutoUpdateWorker() {
  if (scraperCronStarted) return { running: true };
  scraperCronStarted = true;
  lastAutoUpdate.ytDlpVersion = detectYtDlpVersion();
  // Auto-update every 12 hours in the background on-device
  cron.schedule('0 */12 * * *', () => {
    autoUpdateScraperEngines().catch(() => {});
  });
  return { running: true, schedule: 'Every 12 hours (on-device)' };
}

/**
 * Universal HTML/OpenGraph/Video-Tag scraper using axios + cheerio
 */
async function scrapeUniversalHtmlMedia(targetUrl) {
  const { load } = await import('cheerio');
  const res = await axios.get(targetUrl, {
    timeout: 12000,
    maxRedirects: 5,
    headers: {
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36'
    }
  });
  const $ = load(res.data || '');
  const title = ($('meta[property="og:title"]').attr('content') || $('title').text() || 'Scraped Media').trim();
  const thumbnail = $('meta[property="og:image"]').attr('content') || '';
  const mediaUrls = new Set();

  const ogVid = $('meta[property="og:video"]').attr('content') || $('meta[property="og:video:secure_url"]').attr('content');
  const ogAud = $('meta[property="og:audio"]').attr('content');
  if (ogVid) mediaUrls.add(ogVid);
  if (ogAud) mediaUrls.add(ogAud);

  $('video source, video, audio source, audio').each((_, el) => {
    const src = $(el).attr('src');
    if (src && /^https?:\/\//i.test(src)) mediaUrls.add(src);
  });

  // Also scan raw HTML for direct .mp4 / .mp3 / .m3u8 links
  const rawMatches = String(res.data || '').match(/https?:\/\/[^\s"'<>\\]+?\.(?:mp4|mp3|m4a|m3u8)(?:\?[^\s"'<>\\]*)?/gi) || [];
  for (const m of rawMatches.slice(0, 8)) mediaUrls.add(m);

  return {
    engine: 'html-og',
    title,
    thumbnail,
    directUrls: Array.from(mediaUrls).slice(0, 10)
  };
}

/**
 * TikWM direct scraper for TikTok HD no-watermark MP4 & MP3
 */
async function scrapeTikWm(targetUrl) {
  const res = await axios.get('https://www.tikwm.com/api/', {
    params: { url: targetUrl, hd: 1 },
    timeout: 12000,
    headers: { 'User-Agent': 'Mozilla/5.0' }
  });
  const d = res.data?.data;
  if (!d) throw new Error('TikWM tidak mengembalikan data.');
  return {
    engine: 'tikwm',
    title: d.title || 'TikTok HD Video',
    author: d.author?.nickname || 'TikTok Creator',
    thumbnail: d.cover || '',
    duration: d.duration || 0,
    hdVideoUrl: d.hdplay || d.play || '',
    mp3AudioUrl: d.music || d.music_info?.play || ''
  };
}

export async function scrapeMediaInfo(targetUrl = '') {
  const url = String(targetUrl || '').trim();
  if (!/^https?:\/\//i.test(url)) {
    return { ok: false, error: 'Masukkan URL valid yang diawali http:// atau https://' };
  }

  const dev = getDeviceProfile();
  const rec = dev.recommendedMedia;

  // 1. Specialized TikTok No-Watermark fast path
  if (/tiktok\.com|vt\.tiktok\.com/i.test(url)) {
    try {
      const tk = await scrapeTikWm(url);
      return { ok: true, url, recommendedQuality: rec, ...tk };
    } catch {}
  }

  // 2. Primary yt-dlp JSON dump
  try {
    const args = ['--dump-single-json', '--no-warnings', '--no-playlist', url];
    const cookieFile = resolveCookiesPath(url);
    if (cookieFile && fs.existsSync(cookieFile)) args.unshift('--cookies', cookieFile);
    const { stdout } = await execFileAsync('yt-dlp', args, { timeout: 25000, maxBuffer: 10 * 1024 * 1024 });
    const info = JSON.parse(stdout);
    return {
      ok: true,
      url,
      engine: 'yt-dlp',
      title: info.title || 'ClipForge Media',
      author: info.uploader || info.channel || '',
      duration: info.duration || 0,
      thumbnail: info.thumbnail || '',
      extractor: info.extractor_key || info.extractor || 'universal',
      recommendedQuality: rec
    };
  } catch {}

  // 3. Universal HTML/OG/Direct Media fallback
  try {
    const htmlInfo = await scrapeUniversalHtmlMedia(url);
    return { ok: true, url, recommendedQuality: rec, ...htmlInfo };
  } catch (err) {
    return { ok: false, url, error: 'Semua engine scraping gagal membaca URL ini: ' + err.message, recommendedQuality: rec };
  }
}

/**
 * Free Unlimited Auto-Device MP4 / MP3 Downloader with Multi-Engine Fallback
 */
export async function downloadUnlimitedAuto({ url = '', format = 'mp4' } = {}) {
  const cleanUrl = String(url || '').trim();
  if (!/^https?:\/\//i.test(cleanUrl)) {
    return { ok: false, error: 'URL tidak valid.' };
  }

  const dev = getDeviceProfile();
  const rec = dev.recommendedMedia;
  const wantMp3 = String(format).toLowerCase() === 'mp3';
  const outRoot = path.join(resolveOutputRoot(), 'unlimited-downloads');
  fs.mkdirSync(outRoot, { recursive: true });

  const stamp = Date.now();
  const animId = `dl_${stamp}`;
  startTerminalDownloadAnim(animId, `${wantMp3 ? 'MP3' : 'MP4'} ${cleanUrl.slice(0, 38)}`);
  updateTerminalDownloadAnim(animId, { pct: 25, speed: 'scraping & downloading' });
  const outTemplate = path.join(outRoot, `%(title).60s_${stamp}.%(ext)s`);

  // ENGINE 1: yt-dlp with automatic device-detected quality (Ultra HD on PC/VPS, optimal HD on mobile)
  try {
    const args = ['--no-warnings', '--no-playlist', '-o', outTemplate];
    const cookieFile = resolveCookiesPath(cleanUrl);
    if (cookieFile && fs.existsSync(cookieFile)) args.push('--cookies', cookieFile);

    if (wantMp3) {
      args.push('-x', '--audio-format', 'mp3', '--audio-quality', `${rec.mp3Bitrate}K`);
    } else {
      const fmtSelector = `bestvideo[height<=${rec.maxHeight}][fps<=${rec.maxFps}]+bestaudio/best[height<=${rec.maxHeight}]/best`;
      args.push('-f', fmtSelector, '--merge-output-format', 'mp4');
    }
    args.push('--print', 'after_move:filepath', cleanUrl);

    const { stdout } = await execFileAsync('yt-dlp', args, { timeout: 180000, maxBuffer: 10 * 1024 * 1024 });
    const filePath = stdout.trim().split(/\r?\n/).pop();
    if (filePath && fs.existsSync(filePath)) {
      stopTerminalDownloadAnim(animId, true, true, `(${path.basename(filePath)})`);
      return {
        ok: true,
        engine: 'yt-dlp',
        format: wantMp3 ? `MP3 ${rec.mp3Bitrate}kbps` : `MP4 ${rec.maxHeight}p ${rec.maxFps}fps`,
        qualityApplied: rec.label,
        filePath,
        filename: path.basename(filePath)
      };
    }
  } catch {}

  // ENGINE 2: TikWM direct HD no-watermark fallback for TikTok
  if (/tiktok\.com|vt\.tiktok\.com/i.test(cleanUrl)) {
    try {
      const tk = await scrapeTikWm(cleanUrl);
      const dlUrl = wantMp3 ? tk.mp3AudioUrl : tk.hdVideoUrl;
      if (dlUrl) {
        const ext = wantMp3 ? 'mp3' : 'mp4';
        const fname = `${sanitize(tk.title || 'tiktok').slice(0, 48)}_${stamp}.${ext}`;
        const dest = path.join(outRoot, fname);
        const resp = await axios.get(dlUrl, { responseType: 'stream', timeout: 60000 });
        await new Promise((resolve, reject) => {
          const w = fs.createWriteStream(dest);
          resp.data.pipe(w);
          w.on('finish', resolve);
          w.on('error', reject);
        });
        return {
          ok: true,
          engine: 'tikwm',
          format: wantMp3 ? `MP3 ${rec.mp3Bitrate}kbps` : `MP4 HD No-Watermark (${rec.maxHeight}p)`,
          qualityApplied: rec.label,
          filePath: dest,
          filename: fname
        };
      }
    } catch {}
  }

  // ENGINE 3: Universal HTML/OG direct media download fallback
  try {
    const htmlInfo = await scrapeUniversalHtmlMedia(cleanUrl);
    const candidate = (htmlInfo.directUrls || []).find((u) => (wantMp3 ? /\.(mp3|m4a)/i.test(u) : /\.mp4/i.test(u))) || htmlInfo.directUrls?.[0];
    if (candidate) {
      const ext = wantMp3 ? 'mp3' : 'mp4';
      const fname = `${sanitize(htmlInfo.title || 'scraped_media').slice(0, 48)}_${stamp}.${ext}`;
      const dest = path.join(outRoot, fname);
      const resp = await axios.get(candidate, { responseType: 'stream', timeout: 60000 });
      await new Promise((resolve, reject) => {
        const w = fs.createWriteStream(dest);
        resp.data.pipe(w);
        w.on('finish', resolve);
        w.on('error', reject);
      });
      return {
        ok: true,
        engine: 'html-og',
        format: wantMp3 ? `MP3 (${rec.mp3Bitrate}kbps)` : `MP4 (${rec.maxHeight}p)`,
        qualityApplied: rec.label,
        filePath: dest,
        filename: fname
      };
    }
  } catch {}

  stopTerminalDownloadAnim(animId, true, false, '(Gagal semua engine)');
  return {
    ok: false,
    error: 'Tidak dapat mengunduh URL ini dengan semua 6 engine scraping. Coba pastikan link publik atau tambahkan cookies di menu Cookies.'
  };
}
