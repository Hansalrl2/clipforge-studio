/**
 * ============================================================================
 *  CLIPFORGE STUDIO v21.0.0 — Live Terminal Download Animation & Log Saver
 *  Renders real-time ANSI spinner/progress in Termux terminal, saves download
 *  history logs, and auto-clears/deletes everything on Kill All from Web UI.
 *  Author  : Hansalrl2
 *  Repo    : https://github.com/Hansalrl2/clipforge-studio
 *  License : AGPL-3.0-only | Copyright (C) 2026 Hansalrl2
 * ============================================================================
 */
import fs from 'fs';
import os from 'os';
import path from 'path';

const DATA_DIR = path.join(os.homedir(), '.clipforge-studio-data');
const TERM_LOG_FILE = path.join(DATA_DIR, 'terminal-download-history.log');
const LOCAL_LOG_DIR = path.resolve('./logs');
const FRAMES = ['⠋', '⠙', '⠹', '⠸', '⠼', '⠴', '⠦', '⠧', '⠇', '⠏'];

const activeJobs = new Map();

function ensureLogDirs() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(LOCAL_LOG_DIR, { recursive: true });
}

export function appendTerminalLog(line) {
  try {
    ensureLogDirs();
    const entry = `[${new Date().toLocaleTimeString('id-ID', { hour12: false })}] ${line}\n`;
    fs.appendFileSync(TERM_LOG_FILE, entry, 'utf-8');
    fs.appendFileSync(path.join(LOCAL_LOG_DIR, 'terminal-downloads.log'), entry, 'utf-8');
  } catch {}
}

function renderBar(pct) {
  const safe = Math.max(0, Math.min(100, Math.round(Number(pct) || 0)));
  const filled = Math.round(safe / 5);
  return `[${'█'.repeat(filled)}${'░'.repeat(20 - filled)}] ${String(safe).padStart(3, ' ')}%`;
}

export function startTerminalDownloadAnim(jobId, label) {
  stopTerminalDownloadAnim(jobId, false);
  let frameIdx = 0;
  const state = {
    label: String(label || 'Mengunduh data...').slice(0, 52),
    pct: 0,
    speed: 'memulai...',
    timer: null
  };

  appendTerminalLog(`MULAI UNDUH: ${state.label}`);

  state.timer = setInterval(() => {
    const spin = FRAMES[frameIdx % FRAMES.length];
    frameIdx += 1;
    const line = `\r\x1b[36m${spin}\x1b[0m \x1b[1m[UNDUH]\x1b[0m ${state.label} \x1b[33m${renderBar(state.pct)}\x1b[0m \x1b[90m(${state.speed})\x1b[0m\x1b[K`;
    try { process.stdout.write(line); } catch {}
  }, 120);

  activeJobs.set(jobId, state);
  return state;
}

export function updateTerminalDownloadAnim(jobId, { pct, speed, label } = {}) {
  const st = activeJobs.get(jobId);
  if (!st) return;
  if (typeof pct === 'number' && !Number.isNaN(pct)) st.pct = pct;
  if (speed) st.speed = String(speed).slice(0, 28);
  if (label) st.label = String(label).slice(0, 52);
}

export function stopTerminalDownloadAnim(jobId, printSummary = true, ok = true, note = '') {
  const st = activeJobs.get(jobId);
  if (!st) return;
  if (st.timer) clearInterval(st.timer);
  activeJobs.delete(jobId);
  if (printSummary) {
    const icon = ok ? '\x1b[32m[SELESAI]\x1b[0m' : '\x1b[31m[BERHENTI]\x1b[0m';
    const pctDone = ok ? 100 : st.pct;
    try {
      process.stdout.write(`\r${icon} ${st.label} ${renderBar(pctDone)} ${note}\x1b[K\n`);
    } catch {}
    appendTerminalLog(`${ok ? 'SELESAI' : 'BERHENTI'}: ${st.label} (${pctDone}%) ${note}`);
  }
}

export function stopAllTerminalAnimationsAndClear({ clearLogs = false } = {}) {
  for (const jobId of Array.from(activeJobs.keys())) {
    stopTerminalDownloadAnim(jobId, false);
  }
  const removed = [];
  if (clearLogs) {
    for (const target of [TERM_LOG_FILE, path.join(LOCAL_LOG_DIR, 'terminal-downloads.log')]) {
      try {
        if (fs.existsSync(target)) {
          fs.unlinkSync(target);
          removed.push(target);
        }
      } catch {}
    }
    try {
      // Clear Termux terminal scrollback & screen cleanly
      process.stdout.write('\x1b[2J\x1b[3J\x1b[H');
      process.stdout.write('\x1b[31m[CLIPFORGE KILL ALL]\x1b[0m Semua animasi unduhan, log terminal & proses telah dihapus dan dimatikan!\n');
    } catch {}
  }
  return { ok: true, clearedLogs: clearLogs, removed };
}

export function readTerminalDownloadLogs() {
  try {
    if (!fs.existsSync(TERM_LOG_FILE)) return { ok: true, logFile: TERM_LOG_FILE, lines: [] };
    const lines = fs.readFileSync(TERM_LOG_FILE, 'utf-8').split(/\r?\n/).filter(Boolean).slice(-80);
    return { ok: true, logFile: TERM_LOG_FILE, lines };
  } catch (err) {
    return { ok: false, error: err.message, lines: [] };
  }
}
