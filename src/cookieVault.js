/**
 * ============================================================================
 *  CLIPFORGE STUDIO v15.0.0 — Multi-Platform Get cookies.txt LOCALLY Vault
 *  Author  : Hansalrl2
 *  Repo    : https://github.com/Hansalrl2/clipforge-studio
 *  License : AGPL-3.0-only | Copyright (C) 2026 Hansalrl2
 * ============================================================================
 */
import fs from 'fs';
import os from 'os';
import path from 'path';

export const COOKIE_PLATFORMS = Object.freeze([
  { id: 'youtube', label: 'YouTube', domains: ['youtube.com', 'youtu.be'] },
  { id: 'tiktok', label: 'TikTok', domains: ['tiktok.com'] },
  { id: 'google', label: 'Google.com', domains: ['google.com', 'accounts.google.com', 'drive.google.com'] },
  { id: 'twitter', label: 'Twitter / X', domains: ['twitter.com', 'x.com'] },
  { id: 'instagram', label: 'Instagram', domains: ['instagram.com'] },
  { id: 'facebook', label: 'Facebook', domains: ['facebook.com', 'fb.com', 'fb.watch'] },
  { id: 'soundcloud', label: 'SoundCloud', domains: ['soundcloud.com'] },
  { id: 'other', label: 'Lainnya (Custom)', domains: [] }
]);

const VALID_IDS = new Set(COOKIE_PLATFORMS.map((p) => p.id));
const PERSIST_COOKIES_DIR = path.join(os.homedir(), '.clipforge-studio-data', 'cookies');
const LOCAL_COOKIES_DIR = path.resolve('./config/cookies');

function ensureDirs() {
  fs.mkdirSync(PERSIST_COOKIES_DIR, { recursive: true });
  fs.mkdirSync(LOCAL_COOKIES_DIR, { recursive: true });
}

export function normalizePlatformId(platform) {
  const p = String(platform || '').toLowerCase().trim();
  if (p === 'x') return 'twitter';
  if (p === 'fb') return 'facebook';
  if (p === 'ig') return 'instagram';
  if (p === 'yt') return 'youtube';
  if (VALID_IDS.has(p)) return p;
  return 'other';
}

export function syncCookieVaultOnBoot() {
  try {
    ensureDirs();
    for (const p of COOKIE_PLATFORMS) {
      const fname = `${p.id}.txt`;
      const localF = path.join(LOCAL_COOKIES_DIR, fname);
      const permF = path.join(PERSIST_COOKIES_DIR, fname);
      if (!fs.existsSync(localF) && fs.existsSync(permF)) {
        fs.copyFileSync(permF, localF);
      } else if (fs.existsSync(localF) && !fs.existsSync(permF)) {
        fs.copyFileSync(localF, permF);
      }
    }
    // Backward-compat sync with legacy config/cookies.txt -> youtube.txt
    const legacyLocal = path.resolve('./config/cookies.txt');
    const ytLocal = path.join(LOCAL_COOKIES_DIR, 'youtube.txt');
    if (fs.existsSync(legacyLocal) && !fs.existsSync(ytLocal)) {
      const txt = fs.readFileSync(legacyLocal, 'utf-8').trim();
      if (txt) savePlatformCookies('youtube', txt);
    }
  } catch {}
}

export function savePlatformCookies(platform, content) {
  ensureDirs();
  const id = normalizePlatformId(platform);
  const clean = String(content || '').trim();
  const header = clean.startsWith('# Netscape HTTP Cookie File') ? clean : `# Netscape HTTP Cookie File\n${clean}`;
  const finalTxt = header + '\n';
  fs.writeFileSync(path.join(LOCAL_COOKIES_DIR, `${id}.txt`), finalTxt, 'utf-8');
  fs.writeFileSync(path.join(PERSIST_COOKIES_DIR, `${id}.txt`), finalTxt, 'utf-8');
  if (id === 'youtube') {
    fs.writeFileSync(path.resolve('./config/cookies.txt'), finalTxt, 'utf-8');
    fs.writeFileSync(path.join(os.homedir(), '.clipforge-studio-data', 'cookies.txt'), finalTxt, 'utf-8');
  }
  return getPlatformCookieInfo(id);
}

export function deletePlatformCookies(platform) {
  ensureDirs();
  const id = normalizePlatformId(platform);
  for (const f of [path.join(LOCAL_COOKIES_DIR, `${id}.txt`), path.join(PERSIST_COOKIES_DIR, `${id}.txt`)]) {
    if (fs.existsSync(f)) fs.unlinkSync(f);
  }
  return { ok: true, platform: id };
}

export function getPlatformCookieInfo(platform) {
  ensureDirs();
  const id = normalizePlatformId(platform);
  const meta = COOKIE_PLATFORMS.find((p) => p.id === id) || COOKIE_PLATFORMS[COOKIE_PLATFORMS.length - 1];
  const localF = path.join(LOCAL_COOKIES_DIR, `${id}.txt`);
  const permF = path.join(PERSIST_COOKIES_DIR, `${id}.txt`);
  const activeF = fs.existsSync(localF) ? localF : (fs.existsSync(permF) ? permF : null);
  if (!activeF) {
    return { id, label: meta.label, active: false, entries: 0, updatedAt: null, path: null };
  }
  const raw = fs.readFileSync(activeF, 'utf-8');
  const entries = raw.split(/\r?\n/).filter((l) => l.trim() && !l.trim().startsWith('#')).length;
  const stat = fs.statSync(activeF);
  return {
    id,
    label: meta.label,
    active: entries > 0,
    entries,
    updatedAt: stat.mtime.toISOString(),
    path: activeF
  };
}

export function getCookieVaultStatus() {
  syncCookieVaultOnBoot();
  return COOKIE_PLATFORMS.map((p) => getPlatformCookieInfo(p.id));
}

export function detectPlatformFromCookiesText(content, filename = '') {
  const fn = String(filename || '').toLowerCase();
  const body = String(content || '').toLowerCase();
  for (const p of COOKIE_PLATFORMS) {
    if (p.id === 'other') continue;
    if (fn.includes(p.id) || (p.id === 'twitter' && (fn.includes('x.com') || fn.includes('twitter')))) {
      return p.id;
    }
  }
  for (const p of COOKIE_PLATFORMS) {
    if (p.id === 'other') continue;
    if (p.domains.some((d) => body.includes(d))) return p.id;
  }
  return 'other';
}

export function getCookiePathForUrl(url = '') {
  syncCookieVaultOnBoot();
  const u = String(url || '').toLowerCase();
  let targetId = 'youtube';
  for (const p of COOKIE_PLATFORMS) {
    if (p.domains.some((d) => u.includes(d))) {
      targetId = p.id;
      break;
    }
  }
  const info = getPlatformCookieInfo(targetId);
  if (info.active && info.path) return info.path;
  const fallbackOther = getPlatformCookieInfo('other');
  if (fallbackOther.active && fallbackOther.path) return fallbackOther.path;
  const fallbackYt = getPlatformCookieInfo('youtube');
  if (fallbackYt.active && fallbackYt.path) return fallbackYt.path;
  return null;
}

export function autoImportAllCookiesFromDevice() {
  ensureDirs();
  const searchDirs = [
    '/storage/emulated/0/Download',
    '/storage/emulated/0/Documents',
    path.join(os.homedir(), 'Downloads'),
    path.join(os.homedir(), 'storage/downloads')
  ];
  const imported = [];
  for (const dir of searchDirs) {
    if (!fs.existsSync(dir)) continue;
    let files = [];
    try {
      files = fs.readdirSync(dir).filter((f) => /cookie.*\.txt$/i.test(f));
    } catch { continue; }
    for (const f of files) {
      try {
        const full = path.join(dir, f);
        const content = fs.readFileSync(full, 'utf-8').trim();
        if (!content) continue;
        const platform = detectPlatformFromCookiesText(content, f);
        const saved = savePlatformCookies(platform, content);
        imported.push({ file: f, source: full, platform, entries: saved.entries });
      } catch {}
    }
  }
  return {
    ok: imported.length > 0,
    importedCount: imported.length,
    imported,
    vault: getCookieVaultStatus()
  };
}
