/**
 * ============================================================================
 *  CLIPFORGE STUDIO v16.0.0 — On-Device Offline AI Agent & Serverless App Engine
 *  Author  : Hansalrl2
 *  Repo    : https://github.com/Hansalrl2/clipforge-studio
 *  Mode    : 100% On-Device Serverless (Device CPU/RAM Does All Heavy Lifting)
 *  License : AGPL-3.0-only | Copyright (C) 2026 Hansalrl2
 * ============================================================================
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import { execSync } from 'child_process';
import { nanoid } from 'nanoid';
import dayjs from 'dayjs';
import cron from 'node-cron';
import { getDeviceProfile, saveLocalAiHistory } from './deviceEngine.js';
import { pickAiMoments, generateAiThumbnail } from './aiStudio.js';

const PERSIST_AGENT_DIR = path.join(os.homedir(), '.clipforge-studio-data', 'offline-agent');
const JOBS_FILE = path.join(PERSIST_AGENT_DIR, 'agent-jobs.json');
const activeCronTasks = new Map();

function ensureAgentDir() {
  fs.mkdirSync(PERSIST_AGENT_DIR, { recursive: true });
}

function loadAgentHistory() {
  ensureAgentDir();
  try {
    if (fs.existsSync(JOBS_FILE)) return JSON.parse(fs.readFileSync(JOBS_FILE, 'utf-8'));
  } catch {}
  return [];
}

function saveAgentHistory(list) {
  ensureAgentDir();
  fs.writeFileSync(JOBS_FILE, JSON.stringify(list.slice(0, 40), null, 2), 'utf-8');
}

/**
 * Parses a natural-language instruction locally (Zero-Token Offline AI Agent)
 * and builds an executable on-device multi-step workflow plan.
 */
export function planOfflineAgentTask(instruction = '', url = '') {
  const text = String(instruction || '').trim();
  const lower = text.toLowerCase();
  const dev = getDeviceProfile();
  const steps = [];

  steps.push({
    id: 'device-tune',
    label: `Kalibrasi perangkat lokal (${dev.cpuCores} core, ${dev.totalRamMB} MB RAM -> ${dev.recommendedMedia.label}, ${dev.ffmpegThreads} FFmpeg threads)`,
    action: 'tune'
  });

  if (url || /https?:\/\//i.test(text) || /download|unduh|ambil|clip|klip|potong/.test(lower)) {
    steps.push({
      id: 'media-pipeline',
      label: `Proses media lokal di perangkat (${dev.recommendedMedia.maxHeight}p ${dev.recommendedMedia.maxFps}fps + MP3 ${dev.recommendedMedia.mp3Bitrate}kbps)`,
      action: 'pipeline'
    });
  }

  if (/momen|moment|viral|clip|klip|shorts|reels|tiktok|fyp/.test(lower) || !steps.some((s) => s.action === 'moments')) {
    steps.push({
      id: 'ai-moments',
      label: 'AI Offline Moment Picker: pilih momen retensi tertinggi & hook viral',
      action: 'moments'
    });
  }

  if (/thumb|thumbnail|cover|sampul/.test(lower) || /lengkap|semua|auto/.test(lower)) {
    steps.push({
      id: 'ai-thumbnail',
      label: 'AI Offline Thumbnail Generator (16:9 / 9:16 siap upload)',
      action: 'thumbnail'
    });
  }

  if (/aplikasi|app|serverless|offline|github|build/.test(lower)) {
    steps.push({
      id: 'serverless-bundle',
      label: 'Generate paket Serverless Local App (ClipForge Native Offline PWA + GitHub Auto-Build manifest)',
      action: 'build-serverless'
    });
  }

  return {
    agentId: `AGT-${nanoid(8).toUpperCase()}`,
    createdAt: dayjs().format('YYYY-MM-DD HH:mm:ss'),
    mode: 'ON_DEVICE_OFFLINE_AGENT',
    instruction: text || 'Analisis momen viral & siapkan paket kreator lokal',
    targetUrl: url || (text.match(/https?:\/\/[^\s]+/i) || [''])[0],
    device: {
      platform: dev.platform,
      cpuCores: dev.cpuCores,
      totalRamMB: dev.totalRamMB,
      ffmpegThreads: dev.ffmpegThreads,
      preset: dev.recommendedMedia.label
    },
    steps
  };
}

/**
 * Executes the offline AI Agent plan directly on the user's device (zero external cloud).
 */
export async function runOfflineAgent({ instruction = '', url = '', title = '' }) {
  const plan = planOfflineAgentTask(instruction, url);
  const outputs = {};
  const logs = [`[${dayjs().format('HH:mm:ss')}] Offline AI Agent ${plan.agentId} aktif di perangkat lokal (${plan.device.platform}).`];

  for (const step of plan.steps) {
    logs.push(`[${dayjs().format('HH:mm:ss')}] Menjalankan: ${step.label}`);
    if (step.action === 'moments') {
      const mom = await pickAiMoments({
        title: title || instruction.slice(0, 60) || 'ClipForge Offline Agent Video',
        durationSec: 240,
        maxMoments: 5
      });
      outputs.moments = mom.moments;
      logs.push(`[OK] ${mom.moments.length} momen viral terpilih secara lokal (${mom.engine}).`);
    }
    if (step.action === 'thumbnail') {
      const thumb = generateAiThumbnail({
        title: title || instruction.slice(0, 42) || 'CLIPFORGE OFFLINE AI',
        hookText: (outputs.moments && outputs.moments[0] ? outputs.moments[0].thumbnailText : 'AUTO VIRAL'),
        aspectRatio: /9:16|shorts|tiktok|reels/i.test(instruction) ? '9:16' : '16:9'
      });
      outputs.thumbnail = { ...thumb, previewUrl: `/api/thumbnails/${encodeURIComponent(thumb.filename)}` };
      logs.push(`[OK] Thumbnail dibuat lokal: ${thumb.filename} (${thumb.sizeKB} KB).`);
    }
    if (step.action === 'build-serverless') {
      outputs.serverlessApp = buildServerlessLocalAppManifest();
      logs.push(`[OK] Manifest Serverless App (ClipForge Native) siap di ${outputs.serverlessApp.manifestFile}.`);
    }
  }

  const record = { ...plan, logs, outputs, status: 'COMPLETED' };
  const hist = loadAgentHistory();
  hist.unshift({ agentId: record.agentId, createdAt: record.createdAt, instruction: record.instruction, status: record.status, stepsCount: record.steps.length });
  saveAgentHistory(hist);
  saveLocalAiHistory({ type: 'offline-agent', agentId: record.agentId, instruction: record.instruction });
  return { ok: true, ...record };
}

/**
 * Schedules a local on-device cron job (serverless autopilot using node-cron).
 */
export function scheduleOfflineAgentJob({ name = 'Auto-Clipper Lokal', cronExpr = '0 * * * *', instruction = '' }) {
  if (!cron.validate(cronExpr)) {
    return { ok: false, error: 'Format cron tidak valid. Contoh: "0 * * * *" (setiap jam) atau "*/30 * * * *" (setiap 30 menit).' };
  }
  const jobId = `CRON-${nanoid(6).toUpperCase()}`;
  const task = cron.schedule(cronExpr, () => {
    runOfflineAgent({ instruction: instruction || name }).catch(() => {});
  });
  activeCronTasks.set(jobId, { jobId, name, cronExpr, instruction, createdAt: new Date().toISOString(), task });
  return { ok: true, jobId, name, cronExpr, activeCount: activeCronTasks.size };
}

export function listOfflineAgentStatus() {
  return {
    ok: true,
    mode: '100% On-Device Serverless Offline AI Agent',
    activeSchedules: [...activeCronTasks.values()].map(({ task, ...rest }) => rest),
    recentRuns: loadAgentHistory().slice(0, 10)
  };
}

/**
 * Generates a standalone ClipForge Native Serverless App Manifest & GitHub Auto-Build trigger info.
 */
export function buildServerlessLocalAppManifest() {
  const outDir = path.resolve('./output/serverless-app');
  fs.mkdirSync(outDir, { recursive: true });
  const dev = getDeviceProfile();
  const manifest = {
    appName: 'ClipForge Studio Serverless (ClipForge Native On-Device Edition)',
    version: '16.0.0',
    generatedAt: new Date().toISOString(),
    executionModel: '100% On-Device Serverless (Zero Cloud Server — Device CPU/RAM Runs Everything)',
    hostDevice: {
      platform: dev.platform,
      arch: dev.arch,
      cpuCores: dev.cpuCores,
      totalRamMB: dev.totalRamMB,
      recommendedPreset: dev.recommendedMedia.label
    },
    githubAutoBuildWorkflow: '.github/workflows/auto-build-app.yml',
    closedSourceProtected: true,
    pwaInstallable: true
  };
  const manifestFile = path.join(outDir, 'clipforge-serverless-manifest.json');
  fs.writeFileSync(manifestFile, JSON.stringify(manifest, null, 2), 'utf-8');

  let ghCliAvailable = false;
  try {
    execSync('gh --version', { stdio: 'ignore', timeout: 2000 });
    ghCliAvailable = true;
  } catch {}

  return {
    ok: true,
    manifestFile,
    manifest,
    ghCliAvailable,
    githubTriggerCommand: 'gh workflow run auto-build-app.yml --repo Hansalrl2/clipforge-studio'
  };
}
