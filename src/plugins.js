/**
 * ============================================================================
 *  CLIPFORGE STUDIO v16.0.0 — 28-Module NPM & GitHub Ecosystem Plugin Manager
 *  Author  : Hansalrl2
 *  Repo    : https://github.com/Hansalrl2/clipforge-studio
 *  License : AGPL-3.0-only | Copyright (C) 2026 Hansalrl2
 * ============================================================================
 */
import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const ECOSYSTEM_REPOS = [
  { name: 'yt-dlp/yt-dlp', role: 'Universal 1000+ Site Video/Audio Downloader', cmd: 'yt-dlp --version' },
  { name: 'FFmpeg/FFmpeg', role: 'On-Device Video/Audio Transcoder, Clipper & Thumbnail Engine', cmd: 'ffmpeg -version' },
  { name: 'aria2/aria2', role: 'Multi-Connection Turbo Downloader Accelerator', cmd: 'aria2c --version' },
  { name: 'Unitech/pm2', role: '24/7 Local Background Daemon & Auto-Restart', cmd: 'pm2 -v' },
  { name: 'cli/cli (GitHub CLI)', role: 'Auto-Trigger GitHub Actions Serverless App Builds', cmd: 'gh --version' },
  { name: 'termux/termux-api', role: 'Android Gallery Media Scan & Wake-Lock Bridge', cmd: 'termux-media-scan --help' }
];

function checkBinary(cmd) {
  try {
    const out = execSync(cmd, { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 2500 });
    return { installed: true, version: (out.split('\n')[0] || 'ready').trim().slice(0, 60) };
  } catch {
    return { installed: false, version: null };
  }
}

export function inspectPlugins() {
  let pkgDeps = {};
  try {
    const pkg = JSON.parse(fs.readFileSync(path.resolve('./package.json'), 'utf-8'));
    pkgDeps = pkg.dependencies || {};
  } catch {}

  const npmPlugins = Object.entries(pkgDeps).map(([name, range]) => {
    const installed = fs.existsSync(path.resolve('./node_modules', ...name.split('/')));
    return { name, version: range, installed };
  });

  const systemRepos = ECOSYSTEM_REPOS.map((repo) => ({
    ...repo,
    ...checkBinary(repo.cmd)
  }));

  return {
    version: '16.0.0',
    npmCount: npmPlugins.length,
    npmInstalledCount: npmPlugins.filter((p) => p.installed).length,
    npmPlugins,
    systemRepos
  };
}
