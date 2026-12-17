/**
 * ============================================================================
 *  CLIPFORGE STUDIO v8.1.0 — Cross-Platform Creator Studio
 *  Author  : Hansalrl2
 *  Repo    : https://github.com/Hansalrl2/clipforge-studio
 *  Socials : YT/TikTok @xihanzalidclip | SnackVideo @xihanzalid | IG @yoyocnkg
 *  License : AGPL-3.0-only | Copyright (C) 2026 Hansalrl2
 * ============================================================================
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import sanitize from 'sanitize-filename';
import chalk from 'chalk';
import { getAttributionMeta } from './attribution.js';

export function detectPlatformLabel() {
  if (process.env.TERMUX_VERSION || fs.existsSync('/data/data/com.termux')) return 'Android Termux (Phone/Tablet)';
  if (fs.existsSync('/.dockerenv')) return 'Docker Container';
  if (process.platform === 'win32') return 'Windows PC / RDP';
  if (process.platform === 'darwin') return 'macOS';
  try {
    if (fs.existsSync('/etc/os-release')) {
      const osRel = fs.readFileSync('/etc/os-release', 'utf-8');
      const m = osRel.match(/^PRETTY_NAME="?(.*?)"?$/m);
      if (m && m[1]) return m[1];
    }
  } catch {
    // fallback below
  }
  return 'Linux / VPS';
}

export function printBanner() {
  const meta = getAttributionMeta();
  console.log(chalk.cyan.bold('\n=============================================================='));
  console.log(chalk.yellow.bold(`     ${meta.project.toUpperCase()}  •  v${meta.version}  (${detectPlatformLabel()})`));
  console.log(chalk.magenta.bold(`     Author  : ${meta.author}`));
  console.log(chalk.gray(`     Repo    : ${meta.github}`));
  console.log(chalk.gray(`     Socials : ${meta.socials}`));
  console.log(chalk.cyan.bold('==============================================================\n'));
}

export function resolveOutputRoot() {
  if (process.env.OUTPUT_DIR && process.env.OUTPUT_DIR.trim() !== '') {
    const customDir = path.resolve(process.env.OUTPUT_DIR.trim());
    fs.mkdirSync(customDir, { recursive: true });
    return customDir;
  }

  const androidDownload = '/storage/emulated/0/Download';
  if (fs.existsSync(androidDownload)) {
    const target = path.join(androidDownload, 'ClipForge');
    fs.mkdirSync(target, { recursive: true });
    return target;
  }

  const homeDownloads = path.join(os.homedir(), 'Downloads');
  if (fs.existsSync(homeDownloads)) {
    const target = path.join(homeDownloads, 'ClipForge');
    fs.mkdirSync(target, { recursive: true });
    return target;
  }

  const localFallback = path.resolve('./output/ClipForge');
  fs.mkdirSync(localFallback, { recursive: true });
  return localFallback;
}

export function resolveCookiesPath() {
  const candidates = [
    path.resolve('./config/cookies.txt'),
    path.resolve('./cookies.txt'),
    '/storage/emulated/0/Download/cookies.txt',
    path.join(os.homedir(), 'Downloads', 'cookies.txt')
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) return candidate;
  }
  return null;
}

export function readBatchLinks() {
  const candidates = [path.resolve('./config/links.txt'), path.resolve('./links.txt')];
  const file = candidates.find((p) => fs.existsSync(p));
  if (!file) return [];
  return fs
    .readFileSync(file, 'utf-8')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith('#'));
}

export function safeName(input, fallback = 'clipforge_media') {
  const cleaned = sanitize(String(input || fallback))
    .replace(/\s+/g, '_')
    .replace(/[^a-zA-Z0-9._-]/g, '')
    .slice(0, 72);
  return cleaned || fallback;
}

export function formatBytes(bytes) {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB'];
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1);
  return `${(bytes / Math.pow(1024, idx)).toFixed(2)} ${units[idx]}`;
}

export function makeSafeSlug(title, maxLength = 46) {
  const cleaned = sanitize(title || 'video_download')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/\s+/g, '_')
    .slice(0, maxLength);
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
  return `${cleaned || 'video'}_${stamp}`;
}

export function cleanSubtitleToPlainText(srtContent) {
  if (!srtContent) return '';
  const lines = srtContent.split(/\r?\n/);
  const result = [];
  let prev = '';
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) continue;
    if (/^\d+$/.test(line)) continue;
    if (/^WEBVTT/i.test(line) || /^Kind:/i.test(line) || /^Language:/i.test(line)) continue;
    if (/-->/.test(line)) continue;
    const stripped = line
      .replace(/<[^>]+>/g, '')
      .replace(/\{\\[^}]+\}/g, '')
      .replace(/&nbsp;/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/\s+/g, ' ')
      .trim();
    if (stripped && stripped !== prev) {
      result.push(stripped);
      prev = stripped;
    }
  }
  return result.join(' ');
}
