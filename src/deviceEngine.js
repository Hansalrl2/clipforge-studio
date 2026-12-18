/**
 * ============================================================================
 *  CLIPFORGE STUDIO v21.0.0 — Forced System-Core Probe & On-Device Engine
 *  Author  : Hansalrl2
 *  Repo    : https://github.com/Hansalrl2/clipforge-studio
 *  Privacy : 100% Zero Data Collection — All Processing & AI History Stay Local
 *  License : AGPL-3.0-only | Copyright (C) 2026 Hansalrl2
 * ============================================================================
 */
import os from 'os';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { execSync } from 'child_process';

function detectPlatformLabel() {
  if (process.env.TERMUX_VERSION || fs.existsSync('/data/data/com.termux')) return 'Android Termux (Phone/Tablet)';
  if (fs.existsSync('/.dockerenv')) return 'Docker Container';
  if (process.platform === 'win32') return 'Windows PC / RDP';
  if (process.platform === 'darwin') return 'macOS';
  try {
    if (fs.existsSync('/etc/os-release')) {
      const m = fs.readFileSync('/etc/os-release', 'utf-8').match(/^PRETTY_NAME="?(.*?)"?$/m);
      if (m && m[1]) return m[1];
    }
  } catch {}
  return 'Linux / VPS';
}

function resolveOutputRoot() {
  if (process.env.OUTPUT_DIR && process.env.OUTPUT_DIR.trim() !== '') return path.resolve(process.env.OUTPUT_DIR.trim());
  if (fs.existsSync('/storage/emulated/0/Download')) return path.join('/storage/emulated/0/Download', 'ClipForge');
  const dl = path.join(os.homedir(), 'Downloads');
  if (fs.existsSync(dl)) return path.join(dl, 'ClipForge');
  return path.resolve('./output/ClipForge');
}

function readKernelProcInfo() {
  const proc = {
    kernelVersion: `${os.type()} ${os.release()}`,
    memTotalKB: null,
    memAvailableKB: null,
    swapTotalKB: null,
    cpuHardware: null,
    ffmpegReady: false,
    ytdlpReady: false
  };
  try {
    if (fs.existsSync('/proc/version')) {
      proc.kernelVersion = fs.readFileSync('/proc/version', 'utf-8').trim().slice(0, 140);
    }
  } catch {}
  try {
    if (fs.existsSync('/proc/meminfo')) {
      const txt = fs.readFileSync('/proc/meminfo', 'utf-8');
      const mTotal = txt.match(/^MemTotal:\s+(\d+)\s+kB/m);
      const mAvail = txt.match(/^MemAvailable:\s+(\d+)\s+kB/m);
      const sTotal = txt.match(/^SwapTotal:\s+(\d+)\s+kB/m);
      if (mTotal) proc.memTotalKB = Number(mTotal[1]);
      if (mAvail) proc.memAvailableKB = Number(mAvail[1]);
      if (sTotal) proc.swapTotalKB = Number(sTotal[1]);
    }
  } catch {}
  try {
    if (fs.existsSync('/proc/cpuinfo')) {
      const txt = fs.readFileSync('/proc/cpuinfo', 'utf-8');
      const hw = txt.match(/^(?:Hardware|model name)\s*:\s*(.+)$/m);
      if (hw && hw[1]) proc.cpuHardware = hw[1].trim().slice(0, 80);
    }
  } catch {}
  try {
    execSync('ffmpeg -version', { stdio: 'ignore', timeout: 2500 });
    proc.ffmpegReady = true;
  } catch {}
  try {
    execSync('yt-dlp --version', { stdio: 'ignore', timeout: 2500 });
    proc.ytdlpReady = true;
  } catch {}
  return proc;
}


function detectCpuCoresSafe(clientHardwareConcurrency = 0) {
  try {
    const c = os.cpus();
    if (Array.isArray(c) && c.length > 0) return c.length;
  } catch {}
  try {
    if (typeof os.availableParallelism === 'function') {
      const ap = os.availableParallelism();
      if (ap > 0) return ap;
    }
  } catch {}
  try {
    const out = execSync('nproc', { encoding: 'utf-8', timeout: 2000 }).trim();
    const n = parseInt(out, 10);
    if (Number.isFinite(n) && n > 0) return n;
  } catch {}
  try {
    if (fs.existsSync('/proc/cpuinfo')) {
      const matches = fs.readFileSync('/proc/cpuinfo', 'utf-8').match(/^processor\s*:/gm);
      if (matches && matches.length > 0) return matches.length;
    }
  } catch {}
  const hc = Number(clientHardwareConcurrency || 0);
  if (Number.isFinite(hc) && hc > 0) return hc;
  return 0;
}

export function getRecommendedMediaProfile(totalRamMB, freeRamMB, cpuCores) {
  if (totalRamMB <= 3072 || freeRamMB < 650) {
    return {
      tier: 'low-ram',
      maxHeight: 480,
      maxFps: 30,
      mp3Bitrate: 128,
      label: '480p 30fps + MP3 128kbps',
      reason: 'Perangkat RAM hemat — otomatis pilih 480p 30fps agar tidak lag atau force-close'
    };
  }
  if (totalRamMB <= 6144 || freeRamMB < 1100 || cpuCores <= 2) {
    return {
      tier: 'mid-ram',
      maxHeight: 720,
      maxFps: 30,
      mp3Bitrate: 192,
      label: '720p 30fps + MP3 192kbps',
      reason: 'Perangkat RAM menengah — optimal di 720p 30fps & MP3 192kbps tanpa paksa 4K'
    };
  }
  return {
    tier: 'high-ram',
    maxHeight: 1080,
    maxFps: 60,
    mp3Bitrate: 320,
    label: '1080p 60fps + MP3 320kbps',
    reason: 'Perangkat RAM lega — rekomendasi 1080p 60fps & MP3 320kbps (4K opsional manual)'
  };
}

export function getDeviceProfile(clientProbe = null) {
  const proc = readKernelProcInfo();
  const totalRamMB = proc.memTotalKB
    ? Math.round(proc.memTotalKB / 1024)
    : Math.round(os.totalmem() / (1024 * 1024));
  const freeRamMB = proc.memAvailableKB
    ? Math.round(proc.memAvailableKB / 1024)
    : Math.round(os.freemem() / (1024 * 1024));
  const usedRamMB = Math.max(0, totalRamMB - freeRamMB);
  const cpus = os.cpus() || [];
  const cpuCores = detectCpuCoresSafe(clientProbe && clientProbe.hardwareConcurrency);
  const cpuModel = proc.cpuHardware || (cpus[0] && cpus[0].model) || 'Unknown CPU';
  const platform = detectPlatformLabel();

  const tier = totalRamMB <= 3072 ? 'low-ram' : totalRamMB <= 6144 ? 'mid-ram' : 'high-ram';
  const ffmpegThreads = tier === 'low-ram' ? Math.max(1, Math.min(2, cpuCores || 1)) : Math.max(2, Math.min(cpuCores || 2, 8));
  const recommendedNodeHeapMB = Math.max(256, Math.min(Math.floor(totalRamMB * 0.45), 4096));

  const deviceCoreId = crypto
    .createHash('sha256')
    .update(`${os.platform()}|${os.arch()}|${cpuCores}|${totalRamMB}|${os.hostname()}`)
    .digest('hex')
    .slice(0, 16)
    .toUpperCase();

  return {
    platform,
    arch: os.arch(),
    osRelease: os.release(),
    kernelVersion: proc.kernelVersion,
    cpuCores,
    cpuModel,
    totalRamMB,
    freeRamMB,
    usedRamMB,
    swapTotalMB: proc.swapTotalKB ? Math.round(proc.swapTotalKB / 1024) : 0,
    ramUsagePercent: totalRamMB > 0 ? Math.round((usedRamMB / totalRamMB) * 100) : 0,
    nodeVersion: process.version,
    ffmpegReady: proc.ffmpegReady,
    ytdlpReady: proc.ytdlpReady,
    deviceCoreId,
    tier,
    ffmpegThreads,
    recommendedNodeHeapMB,
    recommendedMedia: getRecommendedMediaProfile(totalRamMB, freeRamMB, cpuCores || 1),
    outputDir: resolveOutputRoot()
  };
}

/**
 * Forced deep system-core verification handshake.
 * Website MUST NOT load unless both backend kernel/OS telemetry AND client browser probe pass.
 */
export function verifyDeepSystemCoreProbe(clientProbe = {}) {
  const core = getDeviceProfile(clientProbe);
  const issues = [];

  if (!core.totalRamMB || core.totalRamMB < 128) issues.push('RAM sistem inti gagal terbaca.');
  if (!core.cpuCores || core.cpuCores < 1) issues.push('Jumlah core CPU sistem gagal terdeteksi.');
  if (!core.arch || !core.osRelease) issues.push('Arsitektur kernel OS tidak terdeteksi.');

  if (!clientProbe || clientProbe.consentGranted !== true) {
    issues.push('Akses deteksi perangkat ditolak atau belum diizinkan oleh pengguna.');
  } else {
    const hc = Number(clientProbe.hardwareConcurrency || 0);
    const sw = Number(clientProbe.screenWidth || 0);
    const sh = Number(clientProbe.screenHeight || 0);
    const ua = String(clientProbe.userAgent || '').trim();
    if (hc < 1) issues.push('Browser gagal memberikan info core CPU (hardwareConcurrency).');
    if (sw < 100 || sh < 100) issues.push('Resolusi layar perangkat gagal terdeteksi.');
    if (!ua) issues.push('Identitas browser/device User-Agent kosong.');
  }

  const verified = issues.length === 0;
  const resultObj = {
    verified,
    verifiedAt: new Date().toISOString(),
    issues,
    deviceCoreId: core.deviceCoreId,
    core,
    clientSummary: verified ? {
      hardwareConcurrency: Number(clientProbe.hardwareConcurrency),
      deviceMemoryGB: clientProbe.deviceMemoryGB ? Number(clientProbe.deviceMemoryGB) : null,
      screen: `${clientProbe.screenWidth}x${clientProbe.screenHeight}`,
      gpuRenderer: String(clientProbe.gpuRenderer || 'Standard GPU').slice(0, 80),
      touchPoints: Number(clientProbe.maxTouchPoints || 0)
    } : null
  };
  if (verified) saveVerifiedDeviceProfile(resultObj);
  return resultObj;
}

export function checkGalleryPermissions() {
  const isTermux = Boolean(process.env.TERMUX_VERSION || fs.existsSync('/data/data/com.termux'));
  const outputDir = resolveOutputRoot();
  let storageWritable = false;
  try {
    fs.mkdirSync(outputDir, { recursive: true });
    const probe = path.join(outputDir, '.clipforge_perm_test');
    fs.writeFileSync(probe, 'ok');
    fs.unlinkSync(probe);
    storageWritable = true;
  } catch {
    storageWritable = false;
  }

  const androidGalleryDir = '/storage/emulated/0/Download';
  const hasAndroidGallery = isTermux ? fs.existsSync(androidGalleryDir) : true;

  return {
    isTermux,
    storageWritable,
    hasAndroidGallery,
    outputDir,
    needsPermissionAction: isTermux && (!hasAndroidGallery || !storageWritable),
    fixCommand: isTermux ? 'termux-setup-storage' : null,
    message: isTermux && !hasAndroidGallery
      ? 'Izin penyimpanan/galeri Android belum aktif. Jalankan "termux-setup-storage" di Termux lalu tekan Izinkan (Allow).'
      : 'Akses penyimpanan & galeri perangkat aktif (100% lokal di perangkat kamu).'
  };
}

export function notifyAndroidMediaScan(filePath) {
  try {
    if (fs.existsSync('/data/data/com.termux') && fs.existsSync(filePath)) {
      execSync(`termux-media-scan "${filePath.replace(/"/g, '')}"`, { stdio: 'ignore', timeout: 5000 });
      return true;
    }
  } catch {}
  return false;
}

export function saveLocalAiHistory(entry) {
  try {
    const histDir = path.resolve('./local-data/ai-history');
    fs.mkdirSync(histDir, { recursive: true });
    const file = path.join(histDir, 'history.jsonl');
    const record = { timestamp: new Date().toISOString(), ...entry };
    fs.appendFileSync(file, JSON.stringify(record) + '\n', 'utf-8');
    return file;
  } catch {
    return null;
  }
}

export function getRealtimeClock() {
  const now = new Date();
  const tz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Local';
  const formatted = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    year: 'numeric',
    month: 'short',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }).format(now);
  return {
    iso: now.toISOString(),
    unixMs: now.getTime(),
    timezone: tz,
    formatted,
    uptimeSec: Math.floor(process.uptime())
  };
}


const DEVICE_PROFILE_FILE = path.join(os.homedir(), '.clipforge-studio-data', 'device-profile.json');

export function getSavedDeviceProfile() {
  try {
    if (fs.existsSync(DEVICE_PROFILE_FILE)) {
      const data = JSON.parse(fs.readFileSync(DEVICE_PROFILE_FILE, 'utf-8'));
      if (data && data.verified === true && (data.core || data.device)) return data;
    }
  } catch {}
  return null;
}

export function saveVerifiedDeviceProfile(result) {
  try {
    fs.mkdirSync(path.dirname(DEVICE_PROFILE_FILE), { recursive: true });
    fs.writeFileSync(DEVICE_PROFILE_FILE, JSON.stringify({ ...result, savedPermanently: true }, null, 2), 'utf-8');
  } catch {}
}

export function clearSavedDeviceProfile() {
  try {
    if (fs.existsSync(DEVICE_PROFILE_FILE)) fs.unlinkSync(DEVICE_PROFILE_FILE);
    return { ok: true, cleared: true };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}
