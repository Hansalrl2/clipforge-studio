/**
 * ============================================================================
 *  CLIPFORGE STUDIO v21.0.0 — Web Power Control, Sleep/Auto-Wake Timer,
 *  Anti-Heat Force Kill Localhost & Developer Hans Nuclear Wipe
 *  Author  : Hansalrl2
 *  Repo    : https://github.com/Hansalrl2/clipforge-studio
 *  License : AGPL-3.0-only | Copyright (C) 2026 Hansalrl2
 * ============================================================================
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execSync } from 'child_process';
import { resolveOutputRoot } from './utils.js';
import { stopAllTerminalAnimationsAndClear } from './terminalProgress.js';

const DATA_DIR = path.join(os.homedir(), '.clipforge-studio-data');
const POWER_STATE_FILE = path.join(DATA_DIR, 'power-state.json');

let sleepState = {
  sleeping: false,
  startedAt: null,
  wakeAt: null,
  durationMinutes: 0,
  reason: ''
};

let serverRef = null;

export function attachHttpServerForPower(srv) {
  serverRef = srv;
}

function savePowerState() {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(POWER_STATE_FILE, JSON.stringify(sleepState, null, 2), 'utf-8');
  } catch {}
}

export function loadPowerStateOnBoot() {
  try {
    if (fs.existsSync(POWER_STATE_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(POWER_STATE_FILE, 'utf-8'));
      if (parsed && parsed.sleeping && parsed.wakeAt && Date.now() < new Date(parsed.wakeAt).getTime()) {
        sleepState = parsed;
      } else {
        sleepState = { sleeping: false, startedAt: null, wakeAt: null, durationMinutes: 0, reason: '' };
        savePowerState();
      }
    }
  } catch {}
  return getPowerStatus();
}

export function getPowerStatus() {
  const now = Date.now();
  if (sleepState.sleeping && sleepState.wakeAt) {
    const wakeMs = new Date(sleepState.wakeAt).getTime();
    if (now >= wakeMs) {
      sleepState = { sleeping: false, startedAt: null, wakeAt: null, durationMinutes: 0, reason: '' };
      savePowerState();
    }
  }
  const remainingSec = sleepState.sleeping && sleepState.wakeAt
    ? Math.max(0, Math.floor((new Date(sleepState.wakeAt).getTime() - now) / 1000))
    : 0;
  return {
    ok: true,
    sleeping: sleepState.sleeping,
    startedAt: sleepState.startedAt,
    wakeAt: sleepState.wakeAt,
    durationMinutes: sleepState.durationMinutes,
    remainingSec,
    reason: sleepState.reason || '',
    pid: process.pid,
    uptimeSec: Math.floor(process.uptime())
  };
}

export function putToolsToSleep({ minutes = 30, reason = 'Mode Istirahat Anti-Panas (Web Control)' } = {}) {
  const mins = Math.max(1, Math.min(1440, Number(minutes) || 30));
  const now = new Date();
  const wake = new Date(now.getTime() + mins * 60 * 1000);

  // Gently terminate any heavy child media processes so CPU cools down immediately
  try { execSync('pkill -f "yt-dlp|ffmpeg|aria2c" 2>/dev/null || true', { stdio: 'ignore', timeout: 2000 }); } catch {}

  sleepState = {
    sleeping: true,
    startedAt: now.toISOString(),
    wakeAt: wake.toISOString(),
    durationMinutes: mins,
    reason: String(reason || 'Mode Istirahat Anti-Panas')
  };
  savePowerState();
  return getPowerStatus();
}

export function wakeToolsNow() {
  sleepState = { sleeping: false, startedAt: null, wakeAt: null, durationMinutes: 0, reason: '' };
  savePowerState();
  return getPowerStatus();
}

/**
 * Force-kill all child media processes + localhost server cleanly (Anti-Panas)
 * Optionally wipes all cached/output/temp data if wipeData === true (Developer Hans mode)
 */
export function triggerForceKillAll({ wipeData = false, dryRun = false } = {}) {
  const wipedPaths = [];

  if (wipeData) {
    const targets = [
      resolveOutputRoot(),
      path.join(DATA_DIR, 'wa-stickers'),
      path.join(DATA_DIR, 'email-outbox.json'),
      path.join(DATA_DIR, 'email-receipts'),
      path.join(DATA_DIR, 'device-profile.json'),
      path.join(DATA_DIR, 'power-state.json'),
      path.join(DATA_DIR, 'terminal-download-history.log'),
      path.join(DATA_DIR, 'offline-ai-models-5gb'),
      path.resolve('./logs'),
      path.resolve('./local-data')
    ];
    for (const t of targets) {
      try {
        if (fs.existsSync(t)) {
          if (!dryRun) fs.rmSync(t, { recursive: true, force: true });
          wipedPaths.push(t);
        }
      } catch {}
    }
  }

  if (!dryRun) {
    stopAllTerminalAnimationsAndClear({ clearLogs: true });
    setTimeout(() => {
      try { execSync('pkill -9 -f "yt-dlp|ffmpeg|aria2c" 2>/dev/null || true', { stdio: 'ignore', timeout: 1500 }); } catch {}
      try { execSync('pm2 stop clipforge-studio 2>/dev/null || true', { stdio: 'ignore', timeout: 1500 }); } catch {}
      try { if (serverRef) serverRef.close(); } catch {}
      process.exit(0);
    }, 350);
  }

  return {
    ok: true,
    action: wipeData ? 'DEV_WIPE_AND_KILL_ALL_LOCALHOST' : 'FORCE_KILL_ALL_LOCALHOST',
    dryRun,
    wipedCount: wipedPaths.length,
    wipedPaths,
    terminalLogsCleared: true,
    message: wipeData
      ? 'Semua data cache/output dihapus paksa & localhost dimatikan agar perangkat dingin!'
      : 'Semua proses berat & localhost dimatikan paksa agar perangkat dingin!'
  };
}
