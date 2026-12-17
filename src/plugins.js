/**
 * ============================================================================
 *  CLIPFORGE STUDIO v7.0.0 — Universal Cross-Device Plugin Manager
 *  Author  : Hansalrl2
 *  Repo    : https://github.com/Hansalrl2/clipforge-studio
 *  License : AGPL-3.0-only | Copyright (C) 2026 Hansalrl2
 * ============================================================================
 */
import { execSync } from 'child_process';

function probeBin(cmd, args = '--version') {
  try {
    const out = execSync(`${cmd} ${args}`, { encoding: 'utf-8', stdio: ['ignore', 'pipe', 'pipe'], timeout: 4000 });
    const firstLine = out.trim().split(/\r?\n/)[0] || 'installed';
    return { installed: true, version: firstLine.slice(0, 90) };
  } catch {
    return { installed: false, version: 'not installed' };
  }
}

export function inspectPlugins() {
  return {
    node: { installed: true, version: process.version, required: true, role: 'Core Studio Runtime' },
    ytDlp: { ...probeBin('yt-dlp', '--version'), required: true, role: '4K Video, Audio & Subtitle Extractor' },
    ffmpeg: { ...probeBin('ffmpeg', '-version'), required: true, role: '4K Stream-Copy, 9:16 Clipper, GIF & Audio Mixer' },
    ffprobe: { ...probeBin('ffprobe', '-version'), required: true, role: 'Media Duration & Stream Analyzer' },
    aria2c: { ...probeBin('aria2c', '--version'), required: false, role: 'Multi-Connection Accelerator Plugin (Optional)' },
    ollama: { ...probeBin('ollama', '--version'), required: false, role: '100% On-Device Local AI Engine (Uses Device RAM/CPU)' },
    pm2: { ...probeBin('pm2', '--version'), required: false, role: '24/7 VPS/RDP Background Process Manager' }
  };
}
