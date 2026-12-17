/**
 * ============================================================================
 *  CLIPFORGE STUDIO v8.1.0 — Universal Cross-Device & NPM Plugin Manager
 *  Author  : Hansalrl2 (@xihanzalidclip)
 *  Repo    : https://github.com/Hansalrl2/clipforge-studio
 *  License : AGPL-3.0-only | Copyright (C) 2026 Hansalrl2
 * ============================================================================
 */
import { execSync } from 'child_process';
import fs from 'fs';
import path from 'path';

function probeBin(cmd, args = '--version') {
  try {
    const out = execSync(`${cmd} ${args}`, { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 4000 });
    const firstLine = out.trim().split(/\r?\n/)[0] || 'installed';
    return { installed: true, version: firstLine.slice(0, 90) };
  } catch {
    return { installed: false, version: 'not installed' };
  }
}

function probeNpm(pkgName) {
  const p = path.resolve('node_modules', pkgName, 'package.json');
  if (fs.existsSync(p)) {
    try {
      const j = JSON.parse(fs.readFileSync(p, 'utf-8'));
      return { installed: true, version: j.version || 'installed' };
    } catch {
      return { installed: true, version: 'installed' };
    }
  }
  return { installed: false, version: 'run npm install' };
}

export function inspectPlugins() {
  return {
    node: { installed: true, version: process.version, required: true, role: 'Core Studio Runtime' },
    ytDlp: { ...probeBin('yt-dlp', '--version'), required: true, role: '4K Video, Audio & Subtitle Extractor' },
    ffmpeg: { ...probeBin('ffmpeg', '-version'), required: true, role: '4K Stream-Copy, 9:16 Clipper, GIF & Offline Music Synth' },
    ffprobe: { ...probeBin('ffprobe', '-version'), required: true, role: 'Media Duration & Stream Analyzer' },
    aria2c: { ...probeBin('aria2c', '--version'), required: false, role: 'Multi-Connection Accelerator Plugin' },
    ollama: { ...probeBin('ollama', '--version'), required: false, role: '100% On-Device Local AI Engine (Uses Device RAM/CPU)' },
    pm2: { ...probeBin('pm2', '--version'), required: false, role: '24/7 VPS/RDP Background Process Manager' },
    npmFluentFfmpeg: { ...probeNpm('fluent-ffmpeg'), required: true, role: 'NPM Pro FFmpeg Clipper Pipeline Plugin' },
    npmNodeId3: { ...probeNpm('node-id3'), required: true, role: 'NPM MP3 ID3 Metadata & Cover Tagger Plugin' },
    npmSrtParser: { ...probeNpm('srt-parser-2'), required: true, role: 'NPM Subtitle Parser & Timing Shifter Plugin' },
    npmQrCode: { ...probeNpm('qrcode'), required: true, role: 'NPM LAN/VPS Quick-Share QR Generator Plugin' },
    npmGoogleGenAI: { ...probeNpm('@google/genai'), required: true, role: 'Official Google Gemini Multi-Key AI SDK' }
  };
}
