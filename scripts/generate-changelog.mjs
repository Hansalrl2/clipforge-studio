#!/usr/bin/env node
/**
 * ============================================================================
 *  CLIPFORGE STUDIO v12.0.0 — Automatic Changelog Generator
 *  Author  : Hansalrl2 (@xihanzalidclip)
 *  Repo    : https://github.com/Hansalrl2/clipforge-studio
 *  License : AGPL-3.0-only | Copyright (C) 2026 Hansalrl2
 * ============================================================================
 */
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

function getRecentCommits(limit = 15) {
  try {
    const out = execSync(`git log -n ${limit} --pretty=format:"- **%ad** (\`%h\`) — %s" --date=short`, {
      encoding: 'utf-8',
      stdio: ['ignore', 'pipe', 'ignore']
    }).trim();
    return out || '- Initial release of ClipForge Studio v12.0.0 (GNU AGPLv3).';
  } catch {
    return '- ClipForge Studio v12.0.0 (Final Complete Edition — GNU AGPLv3).';
  }
}

const commits = getRecentCommits(15);
const timestamp = new Date().toISOString().split('T')[0];

const block = [
  '<!-- AUTO-CHANGELOG:START -->',
  `### 🚀 Latest Automatic Updates (Updated: ${timestamp} — v12.0.0)`,
  '',
  '- **v12.0.0 (Final Complete Edition):** Auto-Changelog generator (`scripts/generate-changelog.mjs` + GitHub Actions), multi-layer official Copyright/Attribution Watermarks across Web App, CLI, Exports & Wiki, expanded QRIS Voluntary Support cards (`CV HANSALRL DIGITAL CLOUD`), and 10-page Wiki Knowledge Base.',
  '- **v6.3.0:** Fixed `.gitignore` whitelist (`!public/music/*.mp3`, `!assets/**`, `!docs/**`) & `push-github.sh` verification so all GIFs, QRIS, Web Hub, and 10 NCS Phonk tracks always push cleanly.',
  '- **v6.2.0:** Universal OS & Linux Distro support (**Kali Linux**, Parrot, Ubuntu, Arch, Fedora, WSL2, Chromebook, Android Termux, macOS, Windows PC/RDP, VPS, Docker), GNU AGPLv3 lock, SEO GitHub Pages Web Hub, and on-device RAM/CPU adaptive engine.',
  '',
  '**Recent Git Commits (Auto-Synced):**',
  commits,
  '<!-- AUTO-CHANGELOG:END -->'
].join('\n');

// Update README.md auto-changelog section
const readmePath = path.resolve('README.md');
if (fs.existsSync(readmePath)) {
  let rm = fs.readFileSync(readmePath, 'utf-8');
  if (rm.includes('<!-- AUTO-CHANGELOG:START -->')) {
    rm = rm.replace(/<!-- AUTO-CHANGELOG:START -->[\s\S]*?<!-- AUTO-CHANGELOG:END -->/, block);
    fs.writeFileSync(readmePath, rm, 'utf-8');
  }
}

// Update wiki/Changelog.md
const wikiCl = path.resolve('wiki/Changelog.md');
fs.mkdirSync(path.dirname(wikiCl), { recursive: true });
fs.writeFileSync(
  wikiCl,
  `# 📜 Auto-Generated Changelog — ClipForge Studio v12.0.0\n\n` +
  `> Automatically updated on every push to \`main\` via \`.github/workflows/auto-changelog.yml\`.\n\n` +
  block + '\n',
  'utf-8'
);
console.log('[AUTO-CHANGELOG] Updated README.md and wiki/Changelog.md successfully.');
