#!/usr/bin/env node
/**
 * ============================================================================
 *  CLIPFORGE STUDIO (v22.0.0)
 *  Author  : Hansalrl2
 *  Repo    : https://github.com/Hansalrl2/clipforge-studio
 *  Socials : YT/TikTok @xihanzalidclip | SnackVideo @xihanzalid | IG @yoyocnkg
 *  License : AGPL-3.0-only | Copyright (C) 2026 Hansalrl2
 * ============================================================================
 */
if (typeof globalThis.File === 'undefined') { globalThis.File = class File {}; }
process.on('unhandledRejection', (err) => console.error('[CLIPFORGE GUARD] Unhandled rejection:', err?.message || err));
process.on('uncaughtException', (err) => console.error('[CLIPFORGE GUARD] Uncaught exception:', err?.message || err));
import http from 'http';
import os from 'os';
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import chalk from 'chalk';
import { verifyAttribution, getAttributionMeta } from './src/attribution.js';
import { verifyIntegrity } from './src/integrity.js';
import { detectPlatformLabel } from './src/utils.js';
import { getDeviceProfile, verifyDeepSystemCoreProbe, getSavedDeviceProfile, clearSavedDeviceProfile, checkGalleryPermissions, getRealtimeClock } from './src/deviceEngine.js';
import { syncCookieVaultOnBoot, getCookieVaultStatus, savePlatformCookies, deletePlatformCookies, autoImportAllCookiesFromDevice, COOKIE_PLATFORMS } from './src/cookieVault.js';
import { pickAiMoments, generateAiThumbnail } from './src/aiStudio.js';
import { createDeveloperOrder, activateDeveloperLicense, getLicenseStatus, issueAndEmailLicense, checkOrderPaymentStatus, listRecentOrders, DEV_PLAN } from './src/licenseEngine.js';
import { listDevPlugins, saveDevPlugin, deleteDevPlugin, runDevPluginCode, ingestKiwiBrowserPayload, getKiwiIngestFeed, getKiwiBrowserSnippet } from './src/devMode.js';
import { inspectPlugins } from './src/plugins.js';
import { readTerminalDownloadLogs } from './src/terminalProgress.js';
import { attachHttpServerForPower, loadPowerStateOnBoot, getPowerStatus, putToolsToSleep, wakeToolsNow, triggerForceKillAll } from './src/powerControl.js';
import { getOfflineAi5GBStatus, runClipperAiAgentOffline, startManualModelDownload, cancelAllModelDownloads } from './src/offlineAiPack5GB.js';
import { startScraperAutoUpdateWorker, getScraperStatus, autoUpdateScraperEngines, scrapeMediaInfo, downloadUnlimitedAuto } from './src/scraperDownloader.js';
import { MINI_NOVELS, DRACIN_PRESETS, replyInteractiveAiChat, searchUnlimitedDracin } from './src/entertainmentHub.js';
import { listWaStickerPacks, buildViralWaStickerAudioPack, resolveStickerFile } from './src/waStickerEngine.js';
import { startOnDeviceMailerWorker, getDeviceMailerStatus, saveDeviceSmtpConfig, flushOutboxQueue, sendTestEmail } from './src/mailerEngine.js';
import { runOfflineAgent, scheduleOfflineAgentJob, listOfflineAgentStatus, buildServerlessLocalAppManifest } from './src/offlineAgent.js';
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
  searchYoutube,
  searchAllPlatforms,
  fetchMetadata,
  downloadVideo4K,
  downloadAudioOnlyMP3,
  extractAudioMP3,
  downloadSubtitles,
  downloadThumbnail
} from './src/downloader.js';
import { parseManualRanges, cutManualRanges, createLoopClip, createGamingSplitClip, createSingleClip, autoSplitParts, createAnimatedGif } from './src/clipper.js';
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

const PERSIST_DIR = path.join(os.homedir(), '.clipforge-studio-data');
function syncPersistentStorageOnBoot() {
  try {
    fs.mkdirSync(PERSIST_DIR, { recursive: true });
    fs.mkdirSync(path.resolve('./config'), { recursive: true });
    for (const fname of ['api-keys.env', 'cookies.txt', 'links.txt']) {
      const localF = path.resolve('./config', fname);
      const permF = path.join(PERSIST_DIR, fname);
      if (!fs.existsSync(localF) && fs.existsSync(permF)) fs.copyFileSync(permF, localF);
      else if (fs.existsSync(localF) && !fs.existsSync(permF)) fs.copyFileSync(localF, permF);
    }
  } catch {}
}
function savePersistentFile(fname, content) {
  fs.mkdirSync(path.resolve('./config'), { recursive: true });
  fs.mkdirSync(PERSIST_DIR, { recursive: true });
  fs.writeFileSync(path.resolve('./config', fname), content, 'utf-8');
  fs.writeFileSync(path.join(PERSIST_DIR, fname), content, 'utf-8');
}
syncPersistentStorageOnBoot();
syncCookieVaultOnBoot();
startOnDeviceMailerWorker();
startScraperAutoUpdateWorker();
loadPowerStateOnBoot();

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

function renderTermBar(pct) {
  const p = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
  const filled = Math.round(p / 5);
  return `[${'#'.repeat(filled)}${'-'.repeat(20 - filled)}] ${String(p).padStart(3, ' ')}%`;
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
      version: '22.0.0',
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

  // Multi-Social Keyword Search (YouTube, TikTok, Instagram, Facebook, SoundCloud)
  if (req.method === 'GET' && pathname === '/api/search') {
    try {
      const q = (urlObj.searchParams.get('q') || '').trim();
      const platform = (urlObj.searchParams.get('platform') || 'all').toLowerCase();
      if (!q) return sendJson(res, 400, { ok: false, error: 'Masukkan kata kunci pencarian.' });
      const items = await searchAllPlatforms(q, platform, 8);
      return sendJson(res, 200, { ok: true, query: q, platform, items });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }

  // Live Job Progress Status
  if (req.method === 'GET' && pathname === '/api/job-status') {
    return sendJson(res, 200, { ok: true, ...currentJob });
  }

  // Forced Deep System-Core Probe Handshake (v22.0.0)
  if (req.method === 'POST' && pathname === '/api/system-probe') {
    try {
      const body = await readBody(req);
      const probe = verifyDeepSystemCoreProbe(body || {});
      return sendJson(res, probe.verified ? 200 : 403, { ok: probe.verified, ...probe });
    } catch (err) {
      return sendJson(res, 500, { ok: false, verified: false, issues: [err.message] });
    }
  }

  // Multi-Platform Get cookies.txt LOCALLY Vault (v22.0.0)
  if (req.method === 'GET' && pathname === '/api/cookies/vault') {
    return sendJson(res, 200, { ok: true, platforms: COOKIE_PLATFORMS, vault: getCookieVaultStatus() });
  }
  if (req.method === 'POST' && pathname === '/api/cookies/save') {
    try {
      const body = await readBody(req);
      if (!body.cookiesText || !String(body.cookiesText).trim()) {
        return sendJson(res, 400, { ok: false, error: 'Isi cookies.txt tidak boleh kosong.' });
      }
      const saved = savePlatformCookies(body.platform || 'youtube', body.cookiesText);
      return sendJson(res, 200, { ok: true, saved, vault: getCookieVaultStatus() });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }
  if (req.method === 'POST' && pathname === '/api/cookies/delete') {
    try {
      const body = await readBody(req);
      deletePlatformCookies(body.platform || 'other');
      return sendJson(res, 200, { ok: true, vault: getCookieVaultStatus() });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }
  if (req.method === 'POST' && (pathname === '/api/cookies/auto-import-all' || pathname === '/api/cookies/auto-import')) {
    try {
      const result = autoImportAllCookiesFromDevice();
      return sendJson(res, result.ok ? 200 : 404, {
        ...result,
        error: result.ok ? undefined : 'Belum ada file *cookies*.txt ditemukan di folder Download. Export dulu dari ekstensi Get cookies.txt LOCALLY atau tempel manual per platform.'
      });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }

  // AI Moment Picker & AI Thumbnail Studio (v22.0.0)
  if (req.method === 'POST' && pathname === '/api/ai-moments') {
    try {
      const body = await readBody(req);
      pushLog('AI Moment Picker menganalisis momen paling viral...', 35);
      const out = await pickAiMoments(body || {});
      pushLog(`AI Moment Picker selesai (${out.moments.length} momen terpilih).`, 100);
      return sendJson(res, 200, out);
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }
  if (req.method === 'POST' && pathname === '/api/ai-thumbnail') {
    try {
      const body = await readBody(req);
      const thumbDir = path.resolve('./output/thumbnails');
      const resThumb = generateAiThumbnail({ ...(body || {}), outputDir: thumbDir });
      return sendJson(res, 200, { ...resThumb, previewUrl: `/api/thumbnails/${encodeURIComponent(resThumb.filename)}` });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }
  if (req.method === 'GET' && pathname.startsWith('/api/thumbnails/')) {
    const safeName = path.basename(decodeURIComponent(pathname.replace('/api/thumbnails/', '')));
    const thumbPath = path.resolve('./output/thumbnails', safeName);
    if (!fs.existsSync(thumbPath)) return sendJson(res, 404, { error: 'Thumbnail tidak ditemukan' });
    const ext = path.extname(safeName).toLowerCase();
    res.writeHead(200, { 'Content-Type': ext === '.svg' ? 'image/svg+xml' : ext === '.png' ? 'image/png' : 'image/jpeg' });
    return fs.createReadStream(thumbPath).pipe(res);
  }

  // Developer Mode Licensing (Rp 15.000 / 3 Bulan + 3-Digit Unique Code + Email Automation)
  if (req.method === 'GET' && pathname === '/api/license/status') {
    return sendJson(res, 200, { ok: true, license: getLicenseStatus(), orders: listRecentOrders(), plan: DEV_PLAN });
  }
  if (req.method === 'POST' && pathname === '/api/license/create-order') {
    try {
      const body = await readBody(req);
      const dev = getDeviceProfile();
      const orderRes = await createDeveloperOrder({ buyerEmail: body.buyerEmail, deviceCoreId: dev.deviceCoreId });
      return sendJson(res, 200, orderRes);
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }
  }
  if (req.method === 'POST' && pathname === '/api/license/check-payment') {
    try {
      const body = await readBody(req);
      return sendJson(res, 200, checkOrderPaymentStatus(body.orderId));
    } catch (err) { return sendJson(res, 400, { ok: false, error: err.message }); }
  }
  if (req.method === 'POST' && pathname === '/api/license/activate') {
    try {
      const body = await readBody(req);
      const dev = getDeviceProfile();
      const act = activateDeveloperLicense({
        token: body.token,
        uniqueCode: body.uniqueCode,
        buyerEmail: body.buyerEmail,
        deviceCoreId: dev.deviceCoreId
      });
      return sendJson(res, act.ok ? 200 : 400, act);
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }
  }
  if (req.method === 'POST' && pathname === '/api/license/webhook-auto-issue') {
    try {
      const body = await readBody(req);
      const webhookSecret = process.env.CLIPFORGE_WEBHOOK_SECRET || '';
      if (!webhookSecret || body.secret !== webhookSecret) {
        return sendJson(res, 403, { ok: false, error: 'Webhook secret tidak valid atau belum dikonfigurasi.' });
      }
      const resIssue = await issueAndEmailLicense({ uniqueCode: body.uniqueCode, buyerEmail: body.buyerEmail, orderId: body.orderId || 'WEBHOOK-AUTO', durationDays: body.durationDays || 90 });
      return sendJson(res, 200, resIssue);
    } catch (err) {
      return sendJson(res, 400, { ok: false, error: err.message });
    }
  }

  // Developer Mode Sandbox & Kiwi Browser Bridge (LOCKED behind Rp 15.000/3bln License)
  if (pathname.startsWith('/api/dev/')) {
    const lic = getLicenseStatus();
    if (!lic.unlocked) {
      return sendJson(res, 402, {
        ok: false,
        locked: true,
        error: 'Mode Developer terkunci. Wajib aktivasi lisensi Rp 15.000 / 3 bulan ke Hans (3 digit transaksi terakhir).',
        plan: DEV_PLAN
      });
    }
    if (req.method === 'GET' && pathname === '/api/dev/plugins') {
      return sendJson(res, 200, { ok: true, plugins: listDevPlugins(), kiwiSnippet: getKiwiBrowserSnippet(PORT), kiwiFeed: getKiwiIngestFeed() });
    }
    if (req.method === 'POST' && pathname === '/api/dev/plugins') {
      try {
        const body = await readBody(req);
        const saved = saveDevPlugin(body || {});
        return sendJson(res, 200, { ok: true, plugin: saved, plugins: listDevPlugins() });
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message });
      }
    }
    if (req.method === 'POST' && pathname === '/api/dev/plugins/delete') {
      const body = await readBody(req);
      return sendJson(res, 200, { ...deleteDevPlugin(body.id), plugins: listDevPlugins() });
    }
    if (req.method === 'POST' && pathname === '/api/dev/run') {
      try {
        const body = await readBody(req);
        const out = await runDevPluginCode(body.code || '', body.input || {});
        return sendJson(res, 200, out);
      } catch (err) {
        return sendJson(res, 400, { ok: false, error: err.message });
      }
    }
    if (req.method === 'POST' && pathname === '/api/dev/kiwi-ingest') {
      const body = await readBody(req);
      const item = ingestKiwiBrowserPayload(body || {});
      return sendJson(res, 200, { ok: true, item, feed: getKiwiIngestFeed() });
    }
    if (req.method === 'GET' && pathname === '/api/dev/kiwi-feed') {
      return sendJson(res, 200, { ok: true, feed: getKiwiIngestFeed(), kiwiSnippet: getKiwiBrowserSnippet(PORT) });
    }
  }

  // v22.0.0 Web Power Control (Sleep/Wake Timer, Anti-Heat Force Kill Localhost & Dev Hans Wipe)
  if (req.method === 'GET' && pathname === '/api/terminal-logs') {
    return sendJson(res, 200, readTerminalDownloadLogs());
  }
  if (req.method === 'GET' && pathname === '/api/power/status') {
    return sendJson(res, 200, getPowerStatus());
  }
  if (req.method === 'POST' && pathname === '/api/power/sleep') {
    try {
      const body = await readBody(req);
      return sendJson(res, 200, putToolsToSleep({ minutes: body.minutes, reason: body.reason }));
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }
  if (req.method === 'POST' && pathname === '/api/power/wake') {
    return sendJson(res, 200, wakeToolsNow());
  }
  if (req.method === 'POST' && pathname === '/api/power/kill-all') {
    try {
      const body = await readBody(req);
      return sendJson(res, 200, triggerForceKillAll({ wipeData: false, dryRun: Boolean(body.dryRun) }));
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }
  if (req.method === 'POST' && pathname === '/api/power/dev-wipe-all') {
    try {
      const body = await readBody(req);
      if (body.confirm !== 'WIPE_HANS_ALL') {
        return sendJson(res, 400, { ok: false, error: 'Konfirmasi WIPE_HANS_ALL wajib dikirim.' });
      }
      return sendJson(res, 200, triggerForceKillAll({ wipeData: true, dryRun: Boolean(body.dryRun) }));
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }

  // v22.0.0 5GB Full Offline AI Clipper Agent Suite
  if (req.method === 'GET' && pathname === '/api/offline-ai-5gb/status') {
    return sendJson(res, 200, getOfflineAi5GBStatus());
  }
  if (req.method === 'POST' && pathname === '/api/offline-ai-5gb/download') {
    try {
      const body = await readBody(req);
      const resDl = startManualModelDownload({ modelId: String(body.modelId || ''), dryRun: Boolean(body.dryRun) });
      return sendJson(res, resDl.ok ? 200 : 400, resDl);
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }
  if (req.method === 'POST' && pathname === '/api/offline-ai-5gb/cancel') {
    return sendJson(res, 200, cancelAllModelDownloads());
  }

  if (req.method === 'POST' && pathname === '/api/offline-ai-5gb/run') {
    try {
      const body = await readBody(req);
      return sendJson(res, 200, runClipperAiAgentOffline({ agentId: body.agentId, topic: body.topic, url: body.url }));
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }

  // v22.0.0 Multi-Engine Free Unlimited Scraper & Auto-Update MP4/MP3 Downloader
  if (req.method === 'GET' && pathname === '/api/scraper/status') {
    return sendJson(res, 200, getScraperStatus());
  }
  if (req.method === 'POST' && pathname === '/api/scraper/auto-update') {
    try {
      const result = await autoUpdateScraperEngines();
      return sendJson(res, 200, result);
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }
  if (req.method === 'POST' && pathname === '/api/scraper/scrape') {
    try {
      const body = await readBody(req);
      const result = await scrapeMediaInfo(body.url);
      return sendJson(res, result.ok ? 200 : 400, result);
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }
  if (req.method === 'POST' && pathname === '/api/scraper/download') {
    try {
      const body = await readBody(req);
      const result = await downloadUnlimitedAuto({ url: body.url, format: body.format || 'mp4' });
      return sendJson(res, result.ok ? 200 : 400, result);
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }

  // v22.0.0 Permanent One-Time Device Hardware Profile
  if (req.method === 'GET' && pathname === '/api/device-profile/saved') {
    const saved = getSavedDeviceProfile();
    return sendJson(res, 200, { ok: true, hasSaved: Boolean(saved), saved });
  }
  if (req.method === 'POST' && pathname === '/api/device-profile/reset') {
    return sendJson(res, 200, clearSavedDeviceProfile());
  }

  // v22.0.0 Interactive AI Chat, Novel & Unlimited Dracin Hub
  if (req.method === 'POST' && pathname === '/api/ai-chat') {
    try {
      const body = await readBody(req);
      const reply = await replyInteractiveAiChat(body.message, body.history);
      return sendJson(res, reply.ok ? 200 : 400, reply);
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }
  if (req.method === 'GET' && pathname === '/api/novels') {
    return sendJson(res, 200, { ok: true, novels: MINI_NOVELS, dracinPresets: DRACIN_PRESETS });
  }
  if (req.method === 'POST' && pathname === '/api/dracin/search') {
    try {
      const body = await readBody(req);
      const data = await searchUnlimitedDracin(body.query);
      return sendJson(res, 200, data);
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }

  // v22.0.0 Viral WhatsApp & WA Business Sticker Audio + .wastickers Pack Builder
  if (req.method === 'GET' && pathname === '/api/wa-sticker/packs') {
    return sendJson(res, 200, listWaStickerPacks());
  }
  if (req.method === 'POST' && pathname === '/api/wa-sticker/build-pack') {
    try {
      const body = await readBody(req);
      const result = await buildViralWaStickerAudioPack(body);
      return sendJson(res, 200, result);
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }
  if (req.method === 'GET' && pathname.startsWith('/api/wa-sticker/download/')) {
    const fname = decodeURIComponent(pathname.replace('/api/wa-sticker/download/', ''));
    const full = resolveStickerFile(fname);
    if (!full) return sendJson(res, 404, { ok: false, error: 'File stiker tidak ditemukan.' });
    const ext = path.extname(full).toLowerCase();
    const mime = ext === '.wastickers' ? 'application/octet-stream'
      : ext === '.webp' ? 'image/webp'
      : ext === '.ogg' ? 'audio/ogg'
      : ext === '.mp3' ? 'audio/mpeg' : 'application/octet-stream';
    res.writeHead(200, {
      'Content-Type': mime,
      'Content-Disposition': `attachment; filename="${path.basename(full)}"`
    });
    fs.createReadStream(full).pipe(res);
    return;
  }

  // v22.0.0 On-Device Serverless Auto-Mailer (Zero Cloud Server)
  if (req.method === 'GET' && pathname === '/api/mailer/status') {
    return sendJson(res, 200, getDeviceMailerStatus());
  }

  if (req.method === 'POST' && pathname === '/api/mailer/config') {
    try {
      const body = await readBody(req);
      const result = saveDeviceSmtpConfig({
        smtpUser: String(body.smtpUser || 'hansalrldigitalcloud.id@gmail.com'),
        smtpPass: String(body.smtpPass || '')
      });
      if (result.ok) {
        flushOutboxQueue().catch(() => {});
      }
      return sendJson(res, result.ok ? 200 : 400, result);
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }

  if (req.method === 'POST' && pathname === '/api/mailer/test') {
    try {
      const body = await readBody(req);
      const result = await sendTestEmail(String(body.to || ''));
      return sendJson(res, 200, { ok: true, ...result });
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }

  if (req.method === 'POST' && pathname === '/api/mailer/flush') {
    try {
      const result = await flushOutboxQueue();
      return sendJson(res, 200, result);
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }

  // v22.0.0 Plugin Hub (28 NPM Modules + 6 GitHub/System Ecosystem Repos)
  if (req.method === 'GET' && pathname === '/api/plugins') {
    return sendJson(res, 200, { ok: true, ...inspectPlugins() });
  }

  // v22.0.0 On-Device Offline AI Agent & Serverless App Builder (ClipForge Native On-Device Edition)
  if (req.method === 'GET' && pathname === '/api/agent/status') {
    return sendJson(res, 200, { ok: true, ...listOfflineAgentStatus() });
  }

  if (req.method === 'POST' && pathname === '/api/agent/run') {
    try {
      const body = await readBody(req);
      const result = await runOfflineAgent({
        instruction: String(body.instruction || ''),
        url: String(body.url || ''),
        title: String(body.title || '')
      });
      return sendJson(res, 200, result);
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }

  if (req.method === 'POST' && pathname === '/api/agent/schedule') {
    try {
      const body = await readBody(req);
      const result = scheduleOfflineAgentJob({
        name: String(body.name || 'Auto-Clipper Lokal'),
        cronExpr: String(body.cronExpr || '0 * * * *'),
        instruction: String(body.instruction || '')
      });
      return sendJson(res, result.ok ? 200 : 400, result);
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }

  if (req.method === 'POST' && pathname === '/api/agent/build-serverless-app') {
    try {
      const result = buildServerlessLocalAppManifest();
      return sendJson(res, 200, result);
    } catch (err) {
      return sendJson(res, 500, { ok: false, error: err.message });
    }
  }

  // Interactive Update Check
  if (req.method === 'GET' && pathname === '/api/check-update') {
    const localVersion = JSON.parse(fs.readFileSync(path.resolve('./package.json'), 'utf-8')).version;
    return sendJson(res, 200, { ok: true, localVersion, remoteVersion: localVersion, hasUpdate: false, updateCommand: './check-update.sh' });
  }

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
let activePort = PORT;
function listenWithFallback(port, retries = 15) {
  server.once('error', (err) => {
    if (err.code === 'EADDRINUSE' && retries > 0) {
      activePort = port + 1;
      console.log(chalk.yellow(`[CLIPFORGE] Port ${port} sedang dipakai, otomatis pindah ke port ${activePort}...`));
      listenWithFallback(activePort, retries - 1);
    } else {
      throw err;
    }
  });
  server.listen(port, HOST, () => {
    printBanner();
    console.log(chalk.green.bold(`  [APP READY] ClipForge Studio v22.0.0 running on ${detectPlatformLabel()}:`));
    console.log(chalk.cyan.bold(`  >>> Local : http://localhost:${port}`));
    console.log(chalk.cyan.bold(`  >>> Bind  : http://${HOST}:${port} (PC / RDP / VPS / LAN Ready)
`));
    console.log(chalk.gray(`  Tip: Di Chrome Android klik titik tiga -> 'Tambahkan ke Layar Utama'`));
    console.log(chalk.gray(`       Di VPS/RDP buka http://<IP-SERVER>:${port} dari browser mana saja!
`));
  });
}
attachHttpServerForPower(server);
listenWithFallback(PORT);

process.on('uncaughtException', (err) => {
  buildErrorReport('Uncaught Server Exception', err);
  console.error('[CLIPFORGE ERROR] Log tersimpan di logs/last-error-report.txt -> Laporkan ke ' + BUG_REPORT_URL);
});
