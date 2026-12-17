/**
 * ============================================================================
 *  CLIPFORGE STUDIO v8.1.0 — On-Device Resource, Permission & Local AI Engine
 *  Author  : Hansalrl2
 *  Repo    : https://github.com/Hansalrl2/clipforge-studio
 *  Privacy : 100% Zero Data Collection — All Processing & AI History Stay Local
 *  License : AGPL-3.0-only | Copyright (C) 2026 Hansalrl2
 * ============================================================================
 */
import os from 'os';
import fs from 'fs';
import path from 'path';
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

export function getDeviceProfile() {
  const totalRamMB = Math.round(os.totalmem() / (1024 * 1024));
  const freeRamMB = Math.round(os.freemem() / (1024 * 1024));
  const usedRamMB = Math.max(0, totalRamMB - freeRamMB);
  const cpuCores = os.cpus()?.length || 2;
  const platform = detectPlatformLabel();

  // Dynamically allocate safe FFmpeg threads & Node heap based on user's own device RAM/CPU
  const tier = totalRamMB <= 3072 ? 'low-ram' : totalRamMB <= 6144 ? 'mid-ram' : 'high-ram';
  const ffmpegThreads = tier === 'low-ram' ? Math.max(1, Math.min(2, cpuCores)) : Math.max(2, Math.min(cpuCores, 8));
  const recommendedNodeHeapMB = Math.max(256, Math.min(Math.floor(totalRamMB * 0.45), 4096));

  return {
    platform,
    arch: os.arch(),
    osRelease: os.release(),
    cpuCores,
    totalRamMB,
    freeRamMB,
    usedRamMB,
    ramUsagePercent: totalRamMB > 0 ? Math.round((usedRamMB / totalRamMB) * 100) : 0,
    tier,
    ffmpegThreads,
    recommendedNodeHeapMB,
    outputDir: resolveOutputRoot()
  };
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
  } catch {
    // Optional helper when termux-api is installed
  }
  return false;
}

/**
 * Saves AI generation output strictly locally inside ./local-data/ai-history/
 * (ignored by git, never transmitted to any external server or developer repo).
 */
export function saveLocalAiHistory(entry) {
  try {
    const histDir = path.resolve('./local-data/ai-history');
    fs.mkdirSync(histDir, { recursive: true });
    const file = path.join(histDir, 'history.jsonl');
    const record = {
      timestamp: new Date().toISOString(),
      ...entry
    };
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
