/**
 * ============================================================================
 *  CLIPFORGE STUDIO v15.0.0 — Sanitized Error Logger & GitHub Bug Reporter
 *  Author  : Hansalrl2
 *  Repo    : https://github.com/Hansalrl2/clipforge-studio
 *  License : AGPL-3.0-only | Copyright (C) 2026 Hansalrl2
 * ============================================================================
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import { getDeviceProfile } from './deviceEngine.js';

export const BUG_REPORT_URL = 'https://github.com/Hansalrl2/clipforge-studio/issues/new?template=bug_report.yml';
export const DISCUSSIONS_URL = 'https://github.com/Hansalrl2/clipforge-studio/discussions';

function redactSensitive(text) {
  return String(text || '')
    .replace(/AIza[0-9A-Za-z_-]{20,}/g, '[REDACTED_GEMINI_KEY]')
    .replace(/gsk_[0-9A-Za-z_-]{20,}/g, '[REDACTED_GROQ_KEY]')
    .replace(/sk-or-v1-[0-9A-Za-z_-]{20,}/g, '[REDACTED_OPENROUTER_KEY]')
    .replace(/ghp_[0-9A-Za-z]{20,}/g, '[REDACTED_TOKEN]')
    .replace(/(C:\\Users\\|\/home\/|\/Users\/)[^\\/\s]+/g, '$1[USER]');
}

export function buildErrorReport(context, err) {
  const dev = getDeviceProfile();
  const msg = redactSensitive(err?.message || String(err));
  const stack = redactSensitive(err?.stack || 'No stack trace');
  const report = [
    '### ClipForge Studio Error Log (Auto-Sanitized)',
    `- **Version:** v15.0.0`,
    `- **Platform:** ${dev.platform} (${dev.arch})`,
    `- **Node.js:** ${process.version}`,
    `- **Device RAM:** ${dev.freeRamMB} MB free / ${dev.totalRamMB} MB total (${dev.tier})`,
    `- **CPU Cores:** ${dev.cpuCores} (FFmpeg threads: ${dev.ffmpegThreads})`,
    `- **Context:** ${context}`,
    `- **Time (UTC):** ${new Date().toISOString()}`,
    '',
    '```text',
    `Error: ${msg}`,
    stack,
    '```',
    '',
    `> Laporkan bug ini di: https://github.com/Hansalrl2/clipforge-studio/issues/new?template=bug_report.yml`
  ].join('\n');

  try {
    const logDir = path.resolve('./logs');
    fs.mkdirSync(logDir, { recursive: true });
    fs.writeFileSync(path.join(logDir, 'last-error-report.txt'), report + '\n', 'utf-8');
  } catch {
    // ignore disk log errors
  }
  return report;
}

export function printCliErrorGuide(context, err) {
  const report = buildErrorReport(context, err);
  console.error('\n================ [CLIPFORGE ERROR DIAGNOSTIC] ================');
  console.error(report);
  console.error('\nSalin log di atas (atau buka file logs/last-error-report.txt) lalu posting di:');
  console.error(`Bug Report : https://github.com/Hansalrl2/clipforge-studio/issues/new?template=bug_report.yml`);
  console.error(`Diskusi    : https://github.com/Hansalrl2/clipforge-studio/discussions`);
  console.error('==============================================================\n');
  return report;
}
