#!/usr/bin/env node
/**
 * ============================================================================
 *  CLIPFORGE STUDIO (v8.1.0)
 *  Author  : Hansalrl2
 *  Repo    : https://github.com/Hansalrl2/clipforge-studio
 *  Socials : YT/TikTok @xihanzalidclip | SnackVideo @xihanzalid | IG @yoyocnkg
 *  License : AGPL-3.0-only | Copyright (C) 2026 Hansalrl2
 * ============================================================================
 */
import http from 'http';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import chalk from 'chalk';
import { verifyAttribution, getAttributionMeta } from './src/attribution.js';
import { verifyIntegrity } from './src/integrity.js';
import { detectPlatformLabel } from './src/utils.js';
import { getDeviceProfile, checkGalleryPermissions, getRealtimeClock } from './src/deviceEngine.js';
import { inspectPlugins } from './src/plugins.js';
import { buildErrorReport, BUG_REPORT_URL, DISCUSSIONS_URL } from './src/errorReporter.js';
import { generateFreeAiMusic, listMusicPresets } from './src/musicGenerator.js';
import QRCode from 'qrcode';
import {
  printBanner,
  resolveOutputRoot,
  resolveCookiesPath,
  makeSafeSlug
} from './src/utils.js';
import {
  fetchMetadata,
  downloadVideo4K,
  downloadAudioOnlyMP3,
  extractAudioMP3,
  downloadSubtitles,
  downloadThumbnail
} from './src/downloader.js';
import { createSingleClip, autoSplitParts, createAnimatedGif } from './src/clipper.js';
import { generateContentKit, formatContentTxt } from './src/aiGenerator.js';
import { createResultZip } from './src/zipper.js';

function loadEnv() {
  const cfgPath = path.resolve('./config/api-keys.env');
  if (fs.existsSync(cfgPath)) {
    dotenv.config({ path: cfgPath, override: true });
  } else {
    dotenv.config({ override: true });
  }
}

loadEnv();
const ATTR = verifyAttribution();
verifyIntegrity();
const PORT = Number(process.env.PORT || 3000);
const PUBLIC_DIR = path.resolve('./public');

// In-memory job state & SSE clients for live terminal-style progress in the App UI
let currentJob = {
  running: false,
  progress: 0,
  step: 'Siap digunakan',
  logs: [],
  lastResult: null
};
const sseClients = new Set();

function broadcast(event, payload) {
  const msg = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of sseClients) {
    try {
      res.write(msg);
    } catch {
      sseClients.delete(res);
    }
  }
}

function pushLog(message, progress = null) {
  const ts = new Date().toTimeString().slice(0, 8);
  const entry = `[${ts}] ${message}`;
  currentJob.logs.push(entry);
  if (currentJob.logs.length > 80) currentJob.logs.shift();
  currentJob.step = message;
  if (progress !== null) currentJob.progress = progress;
  broadcast('status', currentJob);
}

function sendJson(res, code, data) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 5 * 1024 * 1024) reject(new Error('Payload too large'));
    });
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {});
      } catch {
        reject(new Error('Invalid JSON body'));
      }
    });
    req.on('error', reject);
  });
}

async function runPipelineJob(payload) {
  loadEnv();
  currentJob = { running: true, progress: 5, step: 'Memulai proses...', logs: [], lastResult: null };
  broadcast('status', currentJob);

  const outputRoot = resolveOutputRoot();
  const cookiesPath = resolveCookiesPath();
  const {
    url,
    mode = 'full',
    clipMode = 'none',
    startTime = '00:00:00',
    durationSec = 30,
    aspect = 'original',
    segmentSec = 45
  } = payload;

  try {
    pushLog(`Mengambil metadata: ${url}`, 12);
    const metadata = await fetchMetadata(url, cookiesPath);
    pushLog(`Judul: ${metadata.title} (${metadata.duration})`, 22);

    const slug = makeSafeSlug(metadata.title);
    const workDir = path.join(outputRoot, slug);
    fs.mkdirSync(workDir, { recursive: true });

    let videoPath = null;
    let mp3Path = null;
    let clips = [];
    let kit = null;
    let zipResult = null;

    if (mode === 'mp3') {
      pushLog('Mendownload Audio MP3 320kbps...', 55);
      mp3Path = await downloadAudioOnlyMP3(url, workDir, cookiesPath);
      pushLog(`Audio MP3 selesai: ${path.basename(mp3Path)}`, 95);
    } else {
      pushLog('Mendownload Video MP4 (hingga 4K Ultra HD)...', 35);
      videoPath = await downloadVideo4K(url, workDir, cookiesPath);
      if (!videoPath) throw new Error('File MP4 tidak ditemukan.');
      pushLog(`Video tersimpan: ${path.basename(videoPath)}`, 55);

      if (clipMode === 'single') {
        pushLog(`Memotong klip (${startTime}, ${durationSec}s, ${aspect})...`, 64);
        clips = await createSingleClip(videoPath, workDir, { startTime, durationSec, aspect });
        pushLog(`Klip selesai (${clips.length} file).`, 70);
      } else if (clipMode === 'gif') {
        pushLog(`Membuat Animated GIF HD (${startTime}, ${durationSec}s)...`, 64);
        clips = await createAnimatedGif(videoPath, workDir, { startTime, durationSec });
        pushLog(`GIF animasi selesai (${clips.length} file).`, 70);
      } else if (clipMode === 'split') {
        pushLog(`Auto-Split video menjadi beberapa part (${segmentSec}s)...`, 64);
        clips = await autoSplitParts(videoPath, workDir, Number(segmentSec) || 45, 10);
        pushLog(`Auto-Split selesai (${clips.length} part).`, 70);
      }

      if (mode === 'full') {
        pushLog('Mengekstrak Audio MP3 320kbps via FFmpeg...', 74);
        try {
          mp3Path = await extractAudioMP3(videoPath, workDir);
        } catch (err) {
          pushLog(`MP3 dilewati: ${err.message}`);
        }

        pushLog('Mengunduh Thumbnail HD/4K...', 77);
        await downloadThumbnail(url, workDir, cookiesPath);
        pushLog('Mengambil subtitle Bahasa Indonesia...', 80);
        const subInfo = await downloadSubtitles(url, workDir, cookiesPath);

        pushLog('Menyusun Hook, Caption, Deskripsi & 5 Hashtag (Multi-Key AI)...', 86);
        kit = await generateContentKit(metadata, subInfo);
        fs.writeFileSync(path.join(workDir, 'konten_lengkap.txt'), formatContentTxt(metadata, kit), 'utf-8');
        fs.writeFileSync(path.join(workDir, 'subtitle_indonesia.txt'), kit.subtitle_id || '', 'utf-8');
        pushLog(`AI Kit selesai (${kit.provider}).`, 92);

        pushLog('Mengemas semua hasil ke file .ZIP...', 96);
        const zipPath = path.join(outputRoot, `${slug}.zip`);
        zipResult = await createResultZip(workDir, zipPath);
        pushLog(`ZIP selesai (${zipResult.sizeMB} MB): ${path.basename(zipResult.zipPath)}`, 100);
      }
    }

    currentJob.running = false;
    currentJob.progress = 100;
    currentJob.step = 'Selesai!';
    currentJob.lastResult = {
      title: metadata.title,
      duration: metadata.duration,
      folder: workDir,
      zipFile: zipResult ? path.basename(zipResult.zipPath) : null,
      zipSizeMB: zipResult ? zipResult.sizeMB : null,
      clipsCount: clips.length,
      kit
    };
    broadcast('status', currentJob);
  } catch (err) {
    currentJob.running = false;
    pushLog(`ERROR: ${err.stderr || err.message}`, 0);
  }
}


async function runBatchJobs(urls) {
  loadEnv();
  currentJob = { running: true, progress: 5, step: `Memulai Batch (${urls.length} link)...`, logs: [], lastResult: null };
  broadcast('status', currentJob);

  const outputRoot = resolveOutputRoot();
  const cookiesPath = resolveCookiesPath();
  let okCount = 0;

  for (let i = 0; i < urls.length; i++) {
    const u = urls[i];
    const basePct = Math.floor((i / urls.length) * 100);
    pushLog(`=== [Batch ${i + 1}/${urls.length}] ${u} ===`, Math.max(5, basePct));
    try {
      const metadata = await fetchMetadata(u, cookiesPath);
      const slug = makeSafeSlug(metadata.title);
      const workDir = path.join(outputRoot, slug);
      fs.mkdirSync(workDir, { recursive: true });

      const videoPath = await downloadVideo4K(u, workDir, cookiesPath);
      if (!videoPath) throw new Error('MP4 tidak ditemukan');
      try { await extractAudioMP3(videoPath, workDir); } catch {}
      const subInfo = await downloadSubtitles(u, workDir, cookiesPath);
      const kit = await generateContentKit(metadata, subInfo);
      fs.writeFileSync(path.join(workDir, 'konten_lengkap.txt'), formatContentTxt(metadata, kit), 'utf-8');
      fs.writeFileSync(path.join(workDir, 'subtitle_indonesia.txt'), kit.subtitle_id || '', 'utf-8');
      const zipPath = path.join(outputRoot, `${slug}.zip`);
      const zipRes = await createResultZip(workDir, zipPath);
      okCount++;
      pushLog(`Selesai [${i + 1}/${urls.length}]: ${path.basename(zipRes.zipPath)} (${zipRes.sizeMB} MB)`);
    } catch (err) {
      pushLog(`Gagal [${i + 1}/${urls.length}]: ${err.stderr || err.message}`);
    }
  }

  currentJob.running = false;
  currentJob.progress = 100;
  currentJob.step = `Batch selesai: ${okCount}/${urls.length} berhasil!`;
  broadcast('status', currentJob);
}

function listZipOutputs() {
  const root = resolveOutputRoot();
  if (!fs.existsSync(root)) return [];
  return fs
    .readdirSync(root)
    .filter((f) => f.endsWith('.zip'))
    .map((name) => {
      const stat = fs.statSync(path.join(root, name));
      return {
        name,
        sizeMB: (stat.size / (1024 * 1024)).toFixed(2),
        modified: stat.mtime.toISOString()
      };
    })
    .sort((a, b) => b.modified.localeCompare(a.modified));
}

const server = http.createServer(async (req, res) => {
  const urlObj = new URL(req.url, `http://localhost:${PORT}`);
  const pathname = urlObj.pathname;

  // Stream optional studio background music (config/bgm.mp3)
  if (req.method === 'GET' && pathname === '/api/bgm.mp3') {
    const bgmFile = path.resolve('./config/bgm.mp3');
    if (!fs.existsSync(bgmFile)) {
      return sendJson(res, 404, { error: 'Taruh file lagu MP3 ke config/bgm.mp3 untuk mengaktifkan Studio BGM Player.' });
    }
    res.writeHead(200, { 'Content-Type': 'audio/mpeg' });
    fs.createReadStream(bgmFile).pipe(res);
    return;
  }

  // Health & App Metadata
  if (req.method === 'GET' && pathname === '/api/health') {
    const cookiesPath = resolveCookiesPath();
    return sendJson(res, 200, {
      ok: true,
      version: '5.0.0',
      outputDir: resolveOutputRoot(),
      hasCookies: Boolean(cookiesPath),
      attribution: getAttributionMeta(),
      job: currentJob
    });
  }

  // Live SSE stream
  if (req.method === 'GET' && pathname === '/api/events') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive'
    });
    res.write(`event: status\ndata: ${JSON.stringify(currentJob)}\n\n`);
    sseClients.add(res);
    req.on('close', () => sseClients.delete(res));
    return;
  }

  // Start Download / Clipper Job
  if (req.method === 'POST' && pathname === '/api/run') {
    if (currentJob.running) {
      return sendJson(res, 409, { error: 'Masih ada proses yang berjalan. Tunggu sampai selesai.' });
    }
    try {
      const body = await readBody(req);
      if (!body.url || !/^https?:\/\//i.test(body.url)) {
        return sendJson(res, 400, { error: 'URL tidak valid. Harus diawali http:// atau https://' });
      }
      runPipelineJob(body);
      return sendJson(res, 202, { started: true });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // Start Batch Queue from Web App
  if (req.method === 'POST' && pathname === '/api/batch') {
    if (currentJob.running) {
      return sendJson(res, 409, { error: 'Masih ada proses berjalan. Tunggu selesai.' });
    }
    try {
      const body = await readBody(req);
      const urls = String(body.urlsText || '')
        .split(/\r?\n/)
        .map((s) => s.trim())
        .filter((s) => s && !s.startsWith('#') && /^https?:\/\//i.test(s));
      if (!urls.length) {
        return sendJson(res, 400, { error: 'Masukkan minimal 1 URL valid (diawali http:// atau https://).' });
      }
      fs.mkdirSync(path.resolve('./config'), { recursive: true });
      fs.writeFileSync(path.resolve('./config/links.txt'), urls.join('\n') + '\n', 'utf-8');
      runBatchJobs(urls);
      return sendJson(res, 202, { started: true, count: urls.length });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }

  // List ZIP outputs
  if (req.method === 'GET' && pathname === '/api/files') {
    return sendJson(res, 200, { outputDir: resolveOutputRoot(), files: listZipOutputs() });
  }

  // Direct ZIP download from browser
  if (req.method === 'GET' && pathname.startsWith('/api/download/')) {
    const safeName = path.basename(decodeURIComponent(pathname.replace('/api/download/', '')));
    const target = path.join(resolveOutputRoot(), safeName);
    if (!fs.existsSync(target) || !safeName.endsWith('.zip')) {
      return sendJson(res, 404, { error: 'File tidak ditemukan' });
    }
    res.writeHead(200, {
      'Content-Type': 'application/zip',
      'Content-Disposition': `attachment; filename="${safeName}"`
    });
    fs.createReadStream(target).pipe(res);
    return;
  }

  // Read / Save Unified Config (config/api-keys.env & config/cookies.txt)
  if (req.method === 'GET' && pathname === '/api/config') {
    const envPath = path.resolve('./config/api-keys.env');
    const cookiesPath = path.resolve('./config/cookies.txt');
    return sendJson(res, 200, {
      hasEnv: fs.existsSync(envPath),
      hasCookies: fs.existsSync(cookiesPath),
      geminiKeysCount: (process.env.GEMINI_API_KEYS || '').split(',').filter((x) => x.trim() && !x.trim().startsWith('ISI_')).length,
      hasGroq: Boolean((process.env.GROQ_API_KEY || '').trim()),
      hasOpenRouter: Boolean((process.env.OPENROUTER_API_KEY || '').trim())
    });
  }

  if (req.method === 'POST' && pathname === '/api/config') {
    try {
      const body = await readBody(req);
      fs.mkdirSync(path.resolve('./config'), { recursive: true });

      if (typeof body.geminiKeys === 'string' || typeof body.groqKey === 'string' || typeof body.openRouterKey === 'string') {
        const envContent = [
          `PORT=${PORT}`,
          `GEMINI_API_KEYS=${(body.geminiKeys || '').trim()}`,
          `GEMINI_MODELS=gemini-2.5-flash,gemini-2.5-flash-lite,gemini-2.0-flash,gemini-2.0-flash-lite`,
          `GROQ_API_KEY=${(body.groqKey || '').trim()}`,
          `GROQ_MODEL=llama-3.3-70b-versatile`,
          `OPENROUTER_API_KEY=${(body.openRouterKey || '').trim()}`,
          `OPENROUTER_MODEL=google/gemini-2.0-flash-exp:free`,
          `OUTPUT_DIR=${(body.outputDir || '').trim()}`
        ].join('\n') + '\n';
        fs.writeFileSync(path.resolve('./config/api-keys.env'), envContent, 'utf-8');
        loadEnv();
      }

      if (typeof body.cookiesText === 'string' && body.cookiesText.trim().length > 20) {
        fs.writeFileSync(path.resolve('./config/cookies.txt'), body.cookiesText.trim() + '\n', 'utf-8');
      }

      return sendJson(res, 200, { saved: true });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }



  // Real-Time Server Clock API
  if (req.method === 'GET' && pathname === '/api/time') {
    return sendJson(res, 200, getRealtimeClock());
  }

  // Live On-Device RAM/CPU Stats, Universal Plugins, Gallery Permissions & Sanitized Error Log API
  if (req.method === 'GET' && pathname === '/api/system-stats') {
    return sendJson(res, 200, {
      version: '8.1.0',
      privacy: 'Zero Data Collection — 100% Local On-Device Execution',
      realtime: getRealtimeClock(),
      device: getDeviceProfile(),
      permissions: checkGalleryPermissions(),
      plugins: inspectPlugins(),
      community: {
        bugReportUrl: BUG_REPORT_URL,
        discussionsUrl: DISCUSSIONS_URL
      }
    });
  }

  if (req.method === 'GET' && pathname === '/api/last-error') {
    const logPath = path.resolve('./logs/last-error-report.txt');
    const report = fs.existsSync(logPath) ? fs.readFileSync(logPath, 'utf-8') : '';
    return sendJson(res, 200, { hasError: Boolean(report), report, bugReportUrl: BUG_REPORT_URL, discussionsUrl: DISCUSSIONS_URL });
  }

  if (req.method === 'POST' && pathname === '/api/report-client-error') {
    try {
      const body = await readBody(req);
      const report = buildErrorReport(body.context || 'Web Studio UI', new Error(body.message || 'Unknown error'));
      return sendJson(res, 200, { report, bugReportUrl: BUG_REPORT_URL, discussionsUrl: DISCUSSIONS_URL });
    } catch (err) {
      return sendJson(res, 400, { error: err.message });
    }
  }


  // Free AI Music Generator API (HuggingFace MusicGen Free API + 100% Offline FFmpeg Synth)
  if (req.method === 'GET' && pathname === '/api/music-presets') {
    return sendJson(res, 200, { presets: listMusicPresets() });
  }

  if (req.method === 'POST' && pathname === '/api/generate-music') {
    try {
      const body = await readBody(req);
      const result = await generateFreeAiMusic({
        prompt: body.prompt || 'dark phonk beat',
        preset: body.preset || 'phonk',
        durationSec: body.durationSec || 12
      });
      return sendJson(res, 200, { ok: true, ...result });
    } catch (err) {
      buildErrorReport('AI Music Generator', err);
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }

  // LAN/VPS Quick-Share QR Code API (npm qrcode plugin)
  if (req.method === 'GET' && pathname === '/api/qr') {
    try {
      const targetUrl = `http://localhost:${PORT}`;
      const dataUrl = await QRCode.toDataURL(targetUrl, { width: 220, margin: 1 });
      return sendJson(res, 200, { url: targetUrl, qrDataUrl: dataUrl });
    } catch (err) {
      return sendJson(res, 500, { error: err.message });
    }
  }

  // Endless 10-Track NCS Phonk Playlist API
  if (req.method === 'GET' && pathname === '/api/playlist') {
    const manifestPath = path.join(PUBLIC_DIR, 'music', 'playlist.json');
    if (fs.existsSync(manifestPath)) {
      const tracks = JSON.parse(fs.readFileSync(manifestPath, 'utf-8'));
      return sendJson(res, 200, { count: tracks.length, platform: detectPlatformLabel(), tracks });
    }
    return sendJson(res, 200, { count: 0, platform: detectPlatformLabel(), tracks: [] });
  }

  // Static files in public/ (with HTTP Range streaming for MP3 audio)
  const relPath = pathname === '/' ? 'index.html' : decodeURIComponent(pathname).replace(/^\/+/, '');
  const staticFile = path.join(PUBLIC_DIR, path.normalize(relPath));
  if (staticFile.startsWith(PUBLIC_DIR) && fs.existsSync(staticFile) && fs.statSync(staticFile).isFile()) {
    const ext = path.extname(staticFile).toLowerCase();
    const mimeMap = {
      '.html': 'text/html; charset=utf-8',
      '.json': 'application/json; charset=utf-8',
      '.png': 'image/png',
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.gif': 'image/gif',
      '.svg': 'image/svg+xml',
      '.css': 'text/css; charset=utf-8',
      '.js': 'application/javascript; charset=utf-8',
      '.mp3': 'audio/mpeg'
    };
    const mime = mimeMap[ext] || 'application/octet-stream';
    const stat = fs.statSync(staticFile);

    if (ext === '.mp3' && req.headers.range) {
      const parts = req.headers.range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10) || 0;
      const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1;
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${stat.size}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': (end - start) + 1,
        'Content-Type': mime
      });
      fs.createReadStream(staticFile, { start, end }).pipe(res);
      return;
    }

    res.writeHead(200, {
      'Content-Type': mime,
      'Content-Length': stat.size,
      'Accept-Ranges': 'bytes'
    });
    fs.createReadStream(staticFile).pipe(res);
    return;
  }

  res.writeHead(404, { 'Content-Type': 'text/plain' });
  res.end('Not Found');
});

const HOST = process.env.HOST || '0.0.0.0';
server.listen(PORT, HOST, () => {
  printBanner();
  console.log(chalk.green.bold(`  [APP READY] ClipForge Studio running on ${detectPlatformLabel()}:`));
  console.log(chalk.cyan.bold(`  >>> Local : http://localhost:${PORT}`));
  console.log(chalk.cyan.bold(`  >>> Bind  : http://${HOST}:${PORT} (PC / RDP / VPS / LAN Ready)\n`));
  console.log(chalk.gray(`  Tip: Di Chrome Android klik titik tiga -> 'Tambahkan ke Layar Utama'`));
  console.log(chalk.gray(`       Di VPS/RDP buka http://<IP-SERVER>:${PORT} dari browser mana saja!\n`));
});

process.on('uncaughtException', (err) => {
  buildErrorReport('Uncaught Server Exception', err);
  console.error('[CLIPFORGE ERROR] Log tersimpan di logs/last-error-report.txt -> Laporkan ke ' + BUG_REPORT_URL);
});
