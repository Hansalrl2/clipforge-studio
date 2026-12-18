/**
 * ============================================================================
 *  CLIPFORGE STUDIO v15.0.0 — Developer Mode Plugin Sandbox & Kiwi Browser Bridge
 *  Author  : Hansalrl2
 *  Repo    : https://github.com/Hansalrl2/clipforge-studio
 *  License : AGPL-3.0-only | Copyright (C) 2026 Hansalrl2
 * ============================================================================
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import vm from 'vm';
import axios from 'axios';
if (typeof globalThis.File === 'undefined') { globalThis.File = class File {}; }

const PERSIST_DEV_DIR = path.join(os.homedir(), '.clipforge-studio-data', 'dev_plugins');
const LOCAL_DEV_DIR = path.resolve('./config/dev_plugins');
const KIWI_FEED_FILE = path.join(PERSIST_DEV_DIR, 'kiwi-ingest-feed.json');

const DEFAULT_TEMPLATES = [
  {
    id: 'kiwi-dom-scraper',
    name: 'Kiwi Browser DOM & Media Scraper',
    description: 'Template scraper untuk mengekstrak tag video/audio & metadata dari URL atau payload Kiwi Browser.',
    code: `// Input tersedia: { url, html, extra }\n// Library tersedia: axios, cheerio, log()\nconst target = input.url || 'https://example.com';\nlog('Memulai scraping dari: ' + target);\nconst html = input.html || (await axios.get(target, { timeout: 10000, headers: { 'User-Agent': 'Mozilla/5.0' } })).data;\nconst $ = cheerio.load(html);\nconst title = $('title').text().trim() || $('meta[property="og:title"]').attr('content') || 'Untitled';\nconst ogVideo = $('meta[property="og:video"]').attr('content') || $('video source').attr('src') || null;\nconst ogImage = $('meta[property="og:image"]').attr('content') || null;\nreturn { title, ogVideo, ogImage, linksFound: $('a').length };`
  },
  {
    id: 'social-hashtag-extractor',
    name: 'Custom Social Hashtag & Meta Extractor',
    description: 'Ekstrak judul, deskripsi, dan hashtag dari halaman publik sosial media.',
    code: `const target = input.url;\nif (!target) return { error: 'Masukkan input.url terlebih dahulu' };\nconst res = await axios.get(target, { timeout: 10000, headers: { 'User-Agent': 'Mozilla/5.0' } });\nconst $ = cheerio.load(res.data);\nconst desc = $('meta[name="description"]').attr('content') || $('meta[property="og:description"]').attr('content') || '';\nconst hashtags = [...new Set((desc.match(/#[a-zA-Z0-9_]+/g) || []))];\nreturn { url: target, title: $('title').text().trim(), desc, hashtags };`
  }
];

function ensureDevDirs() {
  fs.mkdirSync(PERSIST_DEV_DIR, { recursive: true });
  fs.mkdirSync(LOCAL_DEV_DIR, { recursive: true });
  const existing = fs.readdirSync(PERSIST_DEV_DIR).filter((f) => f.endsWith('.json') && f !== 'kiwi-ingest-feed.json');
  if (existing.length === 0) {
    for (const tpl of DEFAULT_TEMPLATES) {
      saveDevPlugin(tpl);
    }
  }
}

export function listDevPlugins() {
  ensureDevDirs();
  const files = fs.readdirSync(PERSIST_DEV_DIR).filter((f) => f.endsWith('.json') && f !== 'kiwi-ingest-feed.json');
  return files.map((f) => {
    try {
      return JSON.parse(fs.readFileSync(path.join(PERSIST_DEV_DIR, f), 'utf-8'));
    } catch { return null; }
  }).filter(Boolean);
}

export function saveDevPlugin({ id, name, description = '', code = '' }) {
  fs.mkdirSync(PERSIST_DEV_DIR, { recursive: true });
  fs.mkdirSync(LOCAL_DEV_DIR, { recursive: true });
  const safeId = String(id || name || `plugin-${Date.now()}`).toLowerCase().replace(/[^a-z0-9-_]+/g, '-').slice(0, 48);
  const record = {
    id: safeId,
    name: String(name || safeId).slice(0, 80),
    description: String(description || '').slice(0, 200),
    code: String(code || ''),
    updatedAt: new Date().toISOString()
  };
  const json = JSON.stringify(record, null, 2);
  fs.writeFileSync(path.join(PERSIST_DEV_DIR, `${safeId}.json`), json, 'utf-8');
  fs.writeFileSync(path.join(LOCAL_DEV_DIR, `${safeId}.json`), json, 'utf-8');
  return record;
}

export function deleteDevPlugin(id) {
  ensureDevDirs();
  const safeId = String(id || '').replace(/[^a-z0-9-_]/gi, '');
  for (const dir of [PERSIST_DEV_DIR, LOCAL_DEV_DIR]) {
    const f = path.join(dir, `${safeId}.json`);
    if (fs.existsSync(f)) fs.unlinkSync(f);
  }
  return { ok: true, id: safeId };
}

export async function runDevPluginCode(code, input = {}) {
  const cheerio = await import('cheerio');
  const logs = [];
  const sandbox = {
    input,
    axios,
    cheerio,
    URL,
    log: (...args) => logs.push(args.map((a) => (typeof a === 'object' ? JSON.stringify(a) : String(a))).join(' ')),
    console: { log: (...args) => logs.push(args.join(' ')) }
  };
  const wrapped = `(async () => {\n${String(code || '')}\n})()`;
  const script = new vm.Script(wrapped, { filename: 'clipforge-dev-plugin.js' });
  const ctx = vm.createContext(sandbox);
  const resultPromise = script.runInContext(ctx, { timeout: 10000 });
  const result = await Promise.race([
    resultPromise,
    new Promise((_, rej) => setTimeout(() => rej(new Error('Plugin timeout (maks 12 detik)')), 12000))
  ]);
  return { ok: true, logs, result };
}

export function ingestKiwiBrowserPayload(payload = {}) {
  ensureDevDirs();
  let feed = [];
  try {
    if (fs.existsSync(KIWI_FEED_FILE)) feed = JSON.parse(fs.readFileSync(KIWI_FEED_FILE, 'utf-8'));
  } catch {}
  const item = {
    id: `kiwi-${Date.now()}`,
    receivedAt: new Date().toISOString(),
    url: String(payload.url || ''),
    title: String(payload.title || 'Kiwi Capture'),
    mediaUrls: Array.isArray(payload.mediaUrls) ? payload.mediaUrls.slice(0, 20) : [],
    note: String(payload.note || '')
  };
  feed.unshift(item);
  fs.writeFileSync(KIWI_FEED_FILE, JSON.stringify(feed.slice(0, 30), null, 2), 'utf-8');
  return item;
}

export function getKiwiIngestFeed() {
  ensureDevDirs();
  try {
    if (fs.existsSync(KIWI_FEED_FILE)) return JSON.parse(fs.readFileSync(KIWI_FEED_FILE, 'utf-8'));
  } catch {}
  return [];
}

export function getKiwiBrowserSnippet(port = 3000) {
  return `// Jalankan di Kiwi Browser DevTools Console:\nconst vids = [...document.querySelectorAll('video, video source')].map(v => v.src || v.currentSrc).filter(Boolean);\nfetch('http://localhost:${port}/api/dev/kiwi-ingest', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ url: location.href, title: document.title, mediaUrls: vids }) }).then(r => r.json()).then(console.log);`;
}
