/**
 * ============================================================================
 *  CLIPFORGE STUDIO v15.0.0 — AI Moment Picker & AI Thumbnail Studio
 *  Author  : Hansalrl2
 *  Repo    : https://github.com/Hansalrl2/clipforge-studio
 *  License : AGPL-3.0-only | Copyright (C) 2026 Hansalrl2
 * ============================================================================
 */
import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import axios from 'axios';
import { saveLocalAiHistory } from './deviceEngine.js';

function secToMMSS(sec) {
  const s = Math.max(0, Math.floor(Number(sec) || 0));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

function heuristicPickMoments({ title = 'Video Viral', description = '', durationSec = 180, transcript = '', maxMoments = 5 }) {
  const dur = Math.max(30, Number(durationSec) || 180);
  const count = Math.max(2, Math.min(8, Number(maxMoments) || 5));
  const hooks = [
    { label: 'Hook Pembuka Paling Nendang', reason: 'Retensi 3 detik pertama tinggi — cocok untuk opening Shorts/Reels', boost: 96 },
    { label: 'Puncak Emosi / Plot Twist', reason: 'Momen klimaks yang memicu komentar & replay penonton', boost: 94 },
    { label: 'Fakta / Insight Utama', reason: 'Bagian paling informatif yang sering di-save & di-share', boost: 91 },
    { label: 'Reaksi Paling Pecah', reason: 'Energi audio & ekspresi tinggi untuk FYP TikTok', boost: 89 },
    { label: 'Closing Punchline / CTA', reason: 'Penutup padat yang mendorong penonton nonton ulang', boost: 87 }
  ];

  // If transcript contains timestamps like [01:20] or 01:20, prioritize those anchors
  const tsMatches = [...String(transcript || '').matchAll(/(?:\[)?(\d{1,2}):(\d{2})(?:\])?\s*([^\n]{6,80})/g)];
  if (tsMatches.length >= 2) {
    return tsMatches.slice(0, count).map((m, idx) => {
      const startSec = Number(m[1]) * 60 + Number(m[2]);
      const endSec = Math.min(dur, startSec + 38);
      const snippet = m[3].trim();
      const hk = hooks[idx % hooks.length];
      return {
        id: idx + 1,
        startSec,
        endSec,
        rangeLabel: `${secToMMSS(startSec)}-${secToMMSS(endSec)}`,
        title: snippet.slice(0, 52),
        hookScore: hk.boost - idx,
        reason: hk.reason,
        thumbnailText: snippet.split(/\s+/).slice(0, 4).join(' ').toUpperCase(),
        suggestedCaption: `${snippet} — tonton sampai habis!`,
        hashtags: ['#shorts', '#fyp', '#reels', '#clipforgestudio', '#viral']
      };
    });
  }

  const clipLen = Math.min(45, Math.max(20, Math.floor(dur / (count + 1))));
  const step = Math.max(clipLen, Math.floor((dur - clipLen) / Math.max(1, count - 1)));
  const cleanTitle = String(title || 'Video').replace(/[^\w\s-]/g, '').trim();
  const baseWords = cleanTitle.split(/\s+/).slice(0, 4).join(' ').toUpperCase() || 'MOMEN VIRAL';

  const moments = [];
  for (let i = 0; i < count; i++) {
    const startSec = Math.min(Math.max(0, i * step + (i === 0 ? 5 : 0)), Math.max(0, dur - clipLen));
    const endSec = Math.min(dur, startSec + clipLen);
    const hk = hooks[i % hooks.length];
    moments.push({
      id: i + 1,
      startSec,
      endSec,
      rangeLabel: `${secToMMSS(startSec)}-${secToMMSS(endSec)}`,
      title: `Part ${i + 1}: ${hk.label}`,
      hookScore: Math.max(78, hk.boost - i * 2),
      reason: hk.reason,
      thumbnailText: i === 0 ? baseWords : `PART ${i + 1} PECAH`,
      suggestedCaption: `${cleanTitle} (${hk.label}) — jangan skip!`,
      hashtags: ['#shorts', '#fyp', '#reels', '#viral', '#clipforgestudio']
    });
  }
  return moments;
}

export async function pickAiMoments(payload = {}) {
  const {
    title = 'Video ClipForge',
    description = '',
    durationSec = 180,
    transcript = '',
    maxMoments = 5
  } = payload;

  let moments = heuristicPickMoments({ title, description, durationSec, transcript, maxMoments });
  let engine = 'Zero-Token Local AI Heuristic';

  // Optional upgrade if user configured Custom AI / Groq / OpenRouter API key
  const customUrl = process.env.CUSTOM_AI_URL || '';
  const customKey = process.env.CUSTOM_AI_KEY || process.env.GROQ_API_KEY || process.env.OPENROUTER_API_KEY || '';
  const customModel = process.env.CUSTOM_AI_MODEL || (process.env.GROQ_API_KEY ? 'llama-3.3-70b-versatile' : 'openai/gpt-4o-mini');
  const endpoint = customUrl || (process.env.GROQ_API_KEY ? 'https://api.groq.com/openai/v1/chat/completions' : (process.env.OPENROUTER_API_KEY ? 'https://openrouter.ai/api/v1/chat/completions' : ''));

  if (endpoint && customKey) {
    try {
      const prompt = `Pilih ${maxMoments} momen paling viral (durasi total ${durationSec} detik) untuk video berjudul "${title}". Deskripsi: "${String(description).slice(0, 300)}". Transkrip: "${String(transcript).slice(0, 900)}". Balas HANYA JSON array berisi objek: {startSec, endSec, title, hookScore, reason, thumbnailText, suggestedCaption}.`;
      const resp = await axios.post(endpoint, {
        model: customModel,
        messages: [{ role: 'user', content: prompt }],
        temperature: 0.5
      }, {
        headers: { Authorization: `Bearer ${customKey}`, 'Content-Type': 'application/json' },
        timeout: 15000
      });
      const raw = resp.data?.choices?.[0]?.message?.content || '';
      const jsonMatch = raw.match(/\[[\s\S]*\]/);
      if (jsonMatch) {
        const parsed = JSON.parse(jsonMatch[0]);
        if (Array.isArray(parsed) && parsed.length > 0) {
          moments = parsed.slice(0, maxMoments).map((m, idx) => {
            const s = Math.max(0, Number(m.startSec) || idx * 25);
            const e = Math.max(s + 15, Number(m.endSec) || s + 35);
            return {
              id: idx + 1,
              startSec: s,
              endSec: e,
              rangeLabel: `${secToMMSS(s)}-${secToMMSS(e)}`,
              title: String(m.title || `Momen Viral #${idx + 1}`).slice(0, 70),
              hookScore: Math.min(99, Math.max(70, Number(m.hookScore) || 90)),
              reason: String(m.reason || 'Dipilih AI berdasarkan potensi retensi tinggi'),
              thumbnailText: String(m.thumbnailText || `MOMEN #${idx + 1}`).toUpperCase().slice(0, 36),
              suggestedCaption: String(m.suggestedCaption || `${title} — momen terbaik!`),
              hashtags: ['#shorts', '#fyp', '#reels', '#viral', '#clipforgestudio']
            };
          });
          engine = `AI API (${customModel})`;
        }
      }
    } catch {
      // Seamless fallback to Zero-Token Local AI Heuristic
    }
  }

  saveLocalAiHistory({ type: 'ai-moments', engine, title, count: moments.length });
  return { ok: true, engine, title, durationSec, moments };
}

function escapeXml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * Generates a ready-to-upload Thumbnail (SVG + optional FFmpeg frame extract JPG <2MB)
 * 100% Termux-safe without native canvas/sharp bindings.
 */
export function generateAiThumbnail({
  videoPath = '',
  timestampSec = 5,
  title = 'CLIPFORGE VIRAL',
  hookText = 'WAJIB TONTON',
  badgeText = 'HD 60FPS',
  aspectRatio = '16:9',
  outputDir = path.resolve('./output/thumbnails')
}) {
  fs.mkdirSync(outputDir, { recursive: true });
  const dims = aspectRatio === '9:16'
    ? { w: 1080, h: 1920, tag: '9x16' }
    : aspectRatio === '1:1'
      ? { w: 1080, h: 1080, tag: '1x1' }
      : { w: 1280, h: 720, tag: '16x9' };

  const slug = String(title || 'thumb').toLowerCase().replace(/[^a-z0-9]+/g, '-').slice(0, 28) || 'thumb';
  const stamp = Date.now();
  const cleanHook = String(hookText || title).toUpperCase().slice(0, 34);
  const cleanSub = String(title || '').slice(0, 48);
  const cleanBadge = String(badgeText || 'VIRAL').toUpperCase().slice(0, 18);

  // If a real local video exists, extract crisp keyframe JPG via FFmpeg first
  if (videoPath && fs.existsSync(videoPath)) {
    const outJpg = path.join(outputDir, `thumb-${slug}-${dims.tag}-${stamp}.jpg`);
    try {
      const vf = `scale=${dims.w}:${dims.h}:force_original_aspect_ratio=increase,crop=${dims.w}:${dims.h},eq=contrast=1.12:saturation=1.22`;
      execFileSync('ffmpeg', [
        '-y',
        '-ss', String(Math.max(0, Number(timestampSec) || 5)),
        '-i', videoPath,
        '-vframes', '1',
        '-vf', vf,
        '-q:v', '2',
        outJpg
      ], { stdio: 'ignore', timeout: 15000 });
      if (fs.existsSync(outJpg)) {
        const sizeKB = Math.round(fs.statSync(outJpg).size / 1024);
        saveLocalAiHistory({ type: 'ai-thumbnail', mode: 'ffmpeg-frame', file: path.basename(outJpg), aspectRatio });
        return {
          ok: true,
          mode: 'ffmpeg-keyframe',
          filename: path.basename(outJpg),
          filePath: outJpg,
          aspectRatio,
          width: dims.w,
          height: dims.h,
          sizeKB,
          hookText: cleanHook,
          suggestedTitle: cleanSub,
          badgeText: cleanBadge
        };
      }
    } catch {
      // Fallback to crisp studio SVG thumbnail below
    }
  }

  // High-contrast MrBeast x Pro NLE vector SVG thumbnail (instant, crisp, <15KB, zero dependencies)
  const outSvg = path.join(outputDir, `thumb-${slug}-${dims.tag}-${stamp}.svg`);
  const fontSizeMain = aspectRatio === '9:16' ? 92 : 84;
  const fontSizeSub = aspectRatio === '9:16' ? 40 : 34;
  const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${dims.w}" height="${dims.h}" viewBox="0 0 ${dims.w} ${dims.h}">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#09090b"/>
      <stop offset="55%" stop-color="#18181b"/>
      <stop offset="100%" stop-color="#431407"/>
    </linearGradient>
    <radialGradient id="glow" cx="75%" cy="25%" r="60%">
      <stop offset="0%" stop-color="#f97316" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="#f97316" stop-opacity="0"/>
    </radialGradient>
  </defs>
  <rect width="100%" height="100%" fill="url(#bg)"/>
  <rect width="100%" height="100%" fill="url(#glow)"/>
  <rect x="44" y="44" width="${dims.w - 88}" height="${dims.h - 88}" rx="28" fill="none" stroke="#f97316" stroke-width="6" stroke-opacity="0.85"/>
  <rect x="84" y="88" width="290" height="62" rx="14" fill="#f97316"/>
  <text x="229" y="130" text-anchor="middle" font-family="Arial Black, Impact, sans-serif" font-size="30" font-weight="900" fill="#09090b">${escapeXml(cleanBadge)}</text>
  <text x="${dims.w / 2}" y="${Math.round(dims.h * 0.52)}" text-anchor="middle" font-family="Arial Black, Impact, sans-serif" font-size="${fontSizeMain}" font-weight="900" fill="#ffffff" stroke="#000000" stroke-width="10" paint-order="stroke">${escapeXml(cleanHook)}</text>
  <text x="${dims.w / 2}" y="${Math.round(dims.h * 0.65)}" text-anchor="middle" font-family="Arial, sans-serif" font-size="${fontSizeSub}" font-weight="700" fill="#fbbf24">${escapeXml(cleanSub)}</text>
  <text x="${dims.w - 88}" y="${dims.h - 78}" text-anchor="end" font-family="Arial, sans-serif" font-size="24" font-weight="700" fill="#a1a1aa">CLIPFORGE STUDIO AI</text>
</svg>`;
  fs.writeFileSync(outSvg, svg, 'utf-8');
  const sizeKB = Math.max(1, Math.round(fs.statSync(outSvg).size / 1024));
  saveLocalAiHistory({ type: 'ai-thumbnail', mode: 'studio-svg', file: path.basename(outSvg), aspectRatio });
  return {
    ok: true,
    mode: 'studio-svg',
    filename: path.basename(outSvg),
    filePath: outSvg,
    aspectRatio,
    width: dims.w,
    height: dims.h,
    sizeKB,
    hookText: cleanHook,
    suggestedTitle: cleanSub,
    badgeText: cleanBadge
  };
}
