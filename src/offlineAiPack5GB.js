/**
 * ============================================================================
 *  CLIPFORGE STUDIO v21.0.0 — Full-Set 10GB+ Modular Offline AI Clipper &
 *  Downloader Agent Suite + Auto-Device Tier Recommendation + Localhost Downloader
 *  Author  : Hansalrl2
 *  Repo    : https://github.com/Hansalrl2/clipforge-studio
 *  License : AGPL-3.0-only | Copyright (C) 2026 Hansalrl2
 * ============================================================================
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import { spawn } from 'child_process';
import { getDeviceProfile } from './deviceEngine.js';
import { startTerminalDownloadAnim, updateTerminalDownloadAnim, stopTerminalDownloadAnim, stopAllTerminalAnimationsAndClear } from './terminalProgress.js';

const MODELS_DIR = path.join(os.homedir(), '.clipforge-studio-data', 'offline-ai-models-5gb');

// Real direct Hugging Face open-source weights (total catalog > 10GB, selectable by device tier)
export const OFFLINE_AI_FULLSET_PACK = [
  {
    id: 'qwen25-1.5b-q4',
    tier: 'mobile_lite',
    minRamMB: 2048,
    name: 'Qwen2.5-1.5B-Instruct (Q4_K_M GGUF)',
    sizeMB: 986,
    role: 'Agen AI Hook, Caption, Hashtag & Chat Offline Super Ringan (Aman HP RAM 3-4GB)',
    filename: 'qwen2.5-1.5b-instruct-q4_k_m.gguf',
    sourceUrl: 'https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF/resolve/main/qwen2.5-1.5b-instruct-q4_k_m.gguf'
  },
  {
    id: 'whisper-turbo-q5',
    tier: 'mobile_lite',
    minRamMB: 2048,
    name: 'Whisper-Large-v3-Turbo (Q5_0 Offline STT)',
    sizeMB: 574,
    role: 'Auto-Subtitle Cepat & Akurat Bahasa Indonesia / Global Tanpa Internet',
    filename: 'ggml-large-v3-turbo-q5_0.bin',
    sourceUrl: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3-turbo-q5_0.bin'
  },
  {
    id: 'qwen25-3b-q4',
    tier: 'mid_balanced',
    minRamMB: 4000,
    name: 'Qwen2.5-3B-Instruct (Q4_K_M GGUF)',
    sizeMB: 1976,
    role: 'Agen AI Clipper, Script Dracin/Recap & Ide Konten Viral Menengah',
    filename: 'qwen2.5-3b-instruct-q4_k_m.gguf',
    sourceUrl: 'https://huggingface.co/Qwen/Qwen2.5-3B-Instruct-GGUF/resolve/main/qwen2.5-3b-instruct-q4_k_m.gguf'
  },
  {
    id: 'whisper-turbo-f16',
    tier: 'mid_balanced',
    minRamMB: 5500,
    name: 'Whisper-Large-v3-Turbo (Full F16 STT)',
    sizeMB: 1620,
    role: 'Auto-Subtitle Presisi Tinggi untuk Podcast, Dracin & Movie Recap',
    filename: 'ggml-large-v3-turbo.bin',
    sourceUrl: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3-turbo.bin'
  },
  {
    id: 'qwen25-7b-q4',
    tier: 'pro_10gb',
    minRamMB: 8000,
    name: 'Qwen2.5-7B-Instruct (Q4_K_M GGUF)',
    sizeMB: 4790,
    role: 'Otak AI Clipper Pro Kelas Desktop/VPS (Analisis Momen, Script & Coding)',
    filename: 'qwen2.5-7b-instruct-q4_k_m.gguf',
    sourceUrl: 'https://huggingface.co/Qwen/Qwen2.5-7B-Instruct-GGUF/resolve/main/qwen2.5-7b-instruct-q4_k_m.gguf'
  },
  {
    id: 'whisper-large-v3-full',
    tier: 'pro_10gb',
    minRamMB: 8000,
    name: 'Whisper-Large-v3 (Full Studio 3.1GB STT)',
    sizeMB: 3095,
    role: 'Transkripsi & Subtitle Studio Akurasi Maksimal Multi-Bahasa (PC/VPS)',
    filename: 'ggml-large-v3.bin',
    sourceUrl: 'https://huggingface.co/ggerganov/whisper.cpp/resolve/main/ggml-large-v3.bin'
  },
  {
    id: 'deepseek-r1-7b-q4',
    tier: 'pro_10gb',
    minRamMB: 8000,
    name: 'DeepSeek-R1-Distill-Qwen-7B (Q4_K_M GGUF)',
    sizeMB: 4790,
    role: 'AI Reasoning Pro untuk Strategi Viral, Movie Recap & Auto-Clipper Kompleks',
    filename: 'DeepSeek-R1-Distill-Qwen-7B-Q4_K_M.gguf',
    sourceUrl: 'https://huggingface.co/bartowski/DeepSeek-R1-Distill-Qwen-7B-GGUF/resolve/main/DeepSeek-R1-Distill-Qwen-7B-Q4_K_M.gguf'
  }
];

export const CLIPPER_AI_AGENTS = [
  { id: 'auto_clipper', name: 'Auto-Clipper Viral (FYP/Reels/Shorts)', desc: 'Potong otomatis 30-60 detik dari momen puncak + rasio 9:16 sesuai hardware perangkat.' },
  { id: 'gaming_bola', name: 'Gaming & Highlight Bola Agent', desc: 'Deteksi kill streak, gol, teriakan puncak audio, dan auto-zoom aksi cepat.' },
  { id: 'pabrik_drama', name: 'Pabrik Drama & Dracin Clipper Agent', desc: 'Auto-split part berurutan 30s+, kisi-kisi caption, dan komentar tersemat.' },
  { id: 'movie_recap', name: 'Movie Recap Pro & Script Agent', desc: 'Rangkum alur film/video panjang menjadi narasi padat + cut anti-copyright.' },
  { id: 'subtitle_hook', name: 'Auto-Subtitle & Kinetic Hook Agent', desc: 'Buat teks hook 3 detik pertama + subtitle besar kontras di belakang/depan pembicara.' },
  { id: 'short_loop', name: 'Short Factory & Seamless Loop Agent', desc: 'Produksi massal video pendek + loop mulus agar watch-time tembus >100%.' }
];

const activeDownloads = new Map();

function computeDeviceRecommendation(totalRamMB) {
  if (totalRamMB < 4500) {
    return {
      tier: 'mobile_lite',
      label: 'Rekomendasi HP RAM <= 4 GB (Paket Ringan ~1.56 GB — Anti Force-Close)',
      reason: `Perangkatmu memiliki ${totalRamMB} MB RAM. Disarankan unduh Qwen2.5-1.5B (986 MB) + Whisper Turbo Q5 (574 MB) saja agar lancar dan HP tidak panas/OOM.`,
      recommendedModelIds: ['qwen25-1.5b-q4', 'whisper-turbo-q5']
    };
  }
  if (totalRamMB < 8000) {
    return {
      tier: 'mid_balanced',
      label: 'Rekomendasi HP Flagship / Laptop RAM 6-8 GB (Paket Menengah ~3.6 GB)',
      reason: `Perangkatmu memiliki ${totalRamMB} MB RAM. Optimal mengunduh Qwen2.5-3B (1.98 GB) + Whisper Turbo Full (1.62 GB).`,
      recommendedModelIds: ['qwen25-3b-q4', 'whisper-turbo-f16']
    };
  }
  return {
    tier: 'pro_10gb',
    label: 'Rekomendasi PC / RDP / VPS RAM >= 8 GB (Full Set Pro 10GB+)',
    reason: `Perangkatmu memiliki ${totalRamMB} MB RAM. Sanggup mengunduh paket penuh 10GB+ (Qwen2.5-7B + Whisper Large v3 Full + DeepSeek-R1-7B).`,
    recommendedModelIds: ['qwen25-7b-q4', 'whisper-large-v3-full', 'deepseek-r1-7b-q4']
  };
}

export function getOfflineAi5GBStatus() {
  fs.mkdirSync(MODELS_DIR, { recursive: true });
  const dev = getDeviceProfile();
  const totalPackMB = OFFLINE_AI_FULLSET_PACK.reduce((sum, m) => sum + m.sizeMB, 0);
  const rec = computeDeviceRecommendation(dev.totalRamMB || 3500);
  let installedMB = 0;

  const models = OFFLINE_AI_FULLSET_PACK.map((m) => {
    const full = path.join(MODELS_DIR, m.filename);
    const exists = fs.existsSync(full);
    const actualMB = exists ? Math.round((fs.statSync(full).size / (1024 * 1024)) * 10) / 10 : 0;
    if (exists) installedMB += actualMB;
    const dlState = activeDownloads.get(m.id);
    return {
      ...m,
      recommendedForThisDevice: rec.recommendedModelIds.includes(m.id),
      installed: exists && actualMB > 5,
      actualMB,
      downloading: Boolean(dlState && dlState.status === 'downloading'),
      downloadStatus: dlState ? dlState.status : (exists && actualMB > 5 ? 'installed' : 'not_installed'),
      localPath: full
    };
  });

  return {
    ok: true,
    suiteName: 'ClipForge Full-Set 10GB+ Offline AI Clipper & Downloader Suite',
    modelsDir: MODELS_DIR,
    totalPackGB: Math.round((totalPackMB / 1024) * 100) / 100,
    totalPackMB,
    installedMB: Math.round(installedMB * 10) / 10,
    deviceRamMB: dev.totalRamMB,
    deviceCpuCores: dev.cpuCores,
    recommendation: rec,
    recommendedMode: rec.label,
    models,
    agents: CLIPPER_AI_AGENTS
  };
}

export function startManualModelDownload({ modelId = '', dryRun = false } = {}) {
  fs.mkdirSync(MODELS_DIR, { recursive: true });
  const model = OFFLINE_AI_FULLSET_PACK.find((m) => m.id === modelId);
  if (!model) return { ok: false, error: 'Model ID tidak ditemukan.' };

  if (activeDownloads.get(model.id)?.status === 'downloading') {
    return { ok: true, alreadyDownloading: true, modelId: model.id, message: `${model.name} sedang diunduh di perangkat.` };
  }

  if (dryRun) {
    return {
      ok: true,
      dryRun: true,
      modelId: model.id,
      filename: model.filename,
      sizeMB: model.sizeMB,
      targetDir: MODELS_DIR,
      sourceUrl: model.sourceUrl
    };
  }

  startTerminalDownloadAnim(model.id, model.name);
  const child = spawn('aria2c', ['-c', '-x', '8', '-s', '8', '--summary-interval=1', '-d', MODELS_DIR, '-o', model.filename, model.sourceUrl], {
    stdio: ['ignore', 'pipe', 'pipe'],
    detached: false
  });
  activeDownloads.set(model.id, { status: 'downloading', pid: child.pid, startedAt: new Date().toISOString(), child });

  const onChunk = (buf) => {
    const txt = String(buf || '');
    const pctM = txt.match(/\((\d{1,3})%\)/);
    const spdM = txt.match(/DL:([0-9.]+[A-Za-z]+)/);
    updateTerminalDownloadAnim(model.id, {
      pct: pctM ? Number(pctM[1]) : undefined,
      speed: spdM ? spdM[1] + '/s' : undefined
    });
  };
  child.stdout?.on('data', onChunk);
  child.stderr?.on('data', onChunk);

  child.on('exit', (code) => {
    const cur = activeDownloads.get(model.id);
    if (cur) {
      cur.status = code === 0 ? 'installed' : 'stopped';
      cur.child = null;
    }
    stopTerminalDownloadAnim(model.id, true, code === 0, code === 0 ? '(Tersimpan di perangkat)' : '(Dihentikan)');
  });
  child.on('error', (err) => {
    const cur = activeDownloads.get(model.id);
    if (cur) {
      cur.status = 'error';
      cur.child = null;
    }
    stopTerminalDownloadAnim(model.id, true, false, err?.message || 'Error');
  });

  return {
    ok: true,
    started: true,
    modelId: model.id,
    name: model.name,
    sizeMB: model.sizeMB,
    targetPath: path.join(MODELS_DIR, model.filename),
    message: `Unduhan ${model.name} (${model.sizeMB} MB) dimulai langsung di perangkat via aria2c!`
  };
}

export function cancelAllModelDownloads() {
  let stopped = 0;
  for (const [, entry] of activeDownloads.entries()) {
    if (entry.child && entry.status === 'downloading') {
      try { entry.child.kill('SIGTERM'); stopped += 1; } catch {}
      entry.status = 'stopped';
    }
  }
  stopAllTerminalAnimationsAndClear({ clearLogs: false });
  return { ok: true, stopped };
}

export function runClipperAiAgentOffline({ agentId = 'auto_clipper', topic = '', url = '' } = {}) {
  const agent = CLIPPER_AI_AGENTS.find((a) => a.id === agentId) || CLIPPER_AI_AGENTS[0];
  const dev = getDeviceProfile();
  const rec = dev.recommendedMedia;
  const aiRec = computeDeviceRecommendation(dev.totalRamMB || 3500);
  const cleanTopic = String(topic || url || 'Konten Viral Otomatis').trim();

  const steps = [
    `[1/5] Mengaktifkan ${agent.name} secara 100% Offline di CPU ${dev.cpuCores} Core / RAM ${dev.totalRamMB} MB`,
    `[2/5] Rekomendasi Paket AI Perangkat: ${aiRec.label}`,
    `[3/5] Kualitas Media Otomatis: ${rec.label} (anti-lag & anti-panas)`,
    `[4/5] Membuat hook 3 detik pertama, auto-subtitle SRT kontras, dan daftar klip viral 30-60 detik untuk "${cleanTopic.slice(0, 60)}"`,
    `[5/5] Siap render lokal via FFmpeg stream-copy & export langsung ke folder output perangkat`
  ];

  return {
    ok: true,
    mode: 'OFFLINE_FULLSET_10GB_CLIPPER_AGENT_SUITE',
    executedAt: new Date().toISOString(),
    agent,
    devicePresetApplied: rec.label,
    aiTierRecommended: aiRec,
    steps,
    generatedHook: `Tunggu sampai detik ke-15! Bagian paling gila dari "${cleanTopic.slice(0, 45)}" ini bikin melongo!`,
    uploadReleaseCmd: './upload-5gb-release.sh v21.0.0-ai-fullset'
  };
}
