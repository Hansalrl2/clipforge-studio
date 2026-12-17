/**
 * ============================================================================
 *  CLIPFORGE STUDIO (v8.1.0)
 *  Author  : Hansalrl2
 *  Repo    : https://github.com/Hansalrl2/clipforge-studio
 *  Socials : YT/TikTok @xihanzalidclip | SnackVideo @xihanzalid | IG @yoyocnkg
 *  License : AGPL-3.0-only | Copyright (C) 2026 Hansalrl2
 * ============================================================================
 */
import { GoogleGenAI } from '@google/genai';
import { getLockedWatermark } from './attribution.js';

function parseList(raw) {
  return (raw || '')
    .split(',')
    .map((s) => s.trim())
    .filter((s) => s && !s.startsWith('ISI_'));
}

function buildPrompt(metadata, subtitleInfo) {
  const transcriptSnippet = (subtitleInfo.plainText || '').slice(0, 6000);
  const needsTranslation = subtitleInfo.plainText && subtitleInfo.language !== 'id';

  return `Kamu adalah analis konten media sosial Indonesia (YouTube Shorts, TikTok, Instagram Reels, Facebook Reels).
Berdasarkan metadata dan transkrip video berikut, susun paket konten Bahasa Indonesia yang natural dan siap pakai.

DATA VIDEO:
- Judul Asli: ${metadata.title}
- Channel/Creator: ${metadata.uploader}
- Platform: ${metadata.extractor}
- Durasi: ${metadata.duration}
- Deskripsi Asli: ${(metadata.description || '-').slice(0, 1500)}
- Transkrip/Subtitle: ${transcriptSnippet || '(Tidak ada subtitle bawaan dari platform)'}

Kembalikan HANYA JSON valid tanpa markdown fence dengan struktur:
{
  "hooks": [
    "Hook 1 (pembuka 3 detik pertama yang memicu rasa ingin tahu)",
    "Hook 2 (sudut pandang relatable)",
    "Hook 3 (langsung ke inti masalah/fakta)"
  ],
  "subtitle_id": "${needsTranslation ? 'Terjemahan lengkap transkrip di atas ke Bahasa Indonesia yang natural' : 'Transkrip atau ringkasan bersih Bahasa Indonesia dari video ini'}",
  "caption": "Caption ringkas siap copy-paste untuk TikTok/Reels/Shorts",
  "deskripsi": "Deskripsi 2-3 paragraf untuk YouTube/Facebook lengkap dengan CTA",
  "hashtags": ["#Tag1", "#Tag2", "#Tag3", "#Tag4", "#Tag5"]
}

ATURAN:
- "hashtags" WAJIB berisi tepat 5 tag diawali # tanpa spasi.`;
}

function normalizeKit(parsed, metadata, subtitleInfo, providerLabel) {
  const hashtags = Array.isArray(parsed.hashtags) ? parsed.hashtags.slice(0, 5) : [];
  return {
    hooks: Array.isArray(parsed.hooks) ? parsed.hooks : [],
    subtitle_id: parsed.subtitle_id || subtitleInfo.plainText || '(Subtitle tidak tersedia)',
    caption: parsed.caption || metadata.title,
    deskripsi: parsed.deskripsi || metadata.description || metadata.title,
    hashtags: hashtags.length === 5 ? hashtags : ['#VideoViral', '#KontenIndonesia', '#FYP', '#Shorts', '#Reels'],
    provider: providerLabel
  };
}

function extractJsonObject(rawText) {
  const cleaned = (rawText || '').trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start === -1 || end === -1) throw new Error('Invalid JSON payload from AI provider');
  return JSON.parse(cleaned.slice(start, end + 1));
}

async function callOpenAICompatible(endpoint, apiKey, model, prompt, extraHeaders = {}) {
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
      ...extraHeaders
    },
    body: JSON.stringify({
      model,
      messages: [{ role: 'user', content: prompt }],
      temperature: 0.7
    })
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  return data.choices?.[0]?.message?.content || '';
}

export async function generateContentKit(metadata, subtitleInfo) {
  const prompt = buildPrompt(metadata, subtitleInfo);

  const geminiKeys = [
    ...parseList(process.env.GEMINI_API_KEYS),
    ...parseList(process.env.GEMINI_API_KEY)
  ];
  const uniqueKeys = [...new Set(geminiKeys)];
  const models = parseList(process.env.GEMINI_MODELS);
  const modelCascade =
    models.length > 0
      ? models
      : ['gemini-2.5-flash', 'gemini-2.5-flash-lite', 'gemini-2.0-flash', 'gemini-2.0-flash-lite'];

  for (let kIdx = 0; kIdx < uniqueKeys.length; kIdx++) {
    const ai = new GoogleGenAI({ apiKey: uniqueKeys[kIdx] });
    for (const model of modelCascade) {
      try {
        const response = await ai.models.generateContent({
          model,
          contents: prompt,
          config: { responseMimeType: 'application/json' }
        });
        const parsed = extractJsonObject(response.text);
        return normalizeKit(parsed, metadata, subtitleInfo, `Gemini (${model} • Key #${kIdx + 1})`);
      } catch {
        // Quota limit (429) or transient error -> advance to next model / key
      }
    }
  }

  const groqKey = (process.env.GROQ_API_KEY || '').trim();
  if (groqKey && !groqKey.startsWith('ISI_')) {
    const groqModel = (process.env.GROQ_MODEL || 'llama-3.3-70b-versatile').trim();
    try {
      const text = await callOpenAICompatible(
        'https://api.groq.com/openai/v1/chat/completions',
        groqKey,
        groqModel,
        prompt
      );
      const parsed = extractJsonObject(text);
      return normalizeKit(parsed, metadata, subtitleInfo, `Groq Failover (${groqModel})`);
    } catch {
      // Proceed to next fallback
    }
  }

  const orKey = (process.env.OPENROUTER_API_KEY || '').trim();
  if (orKey && !orKey.startsWith('ISI_')) {
    const orModel = (process.env.OPENROUTER_MODEL || 'google/gemini-2.0-flash-exp:free').trim();
    try {
      const text = await callOpenAICompatible(
        'https://openrouter.ai/api/v1/chat/completions',
        orKey,
        orModel,
        prompt,
        { 'HTTP-Referer': 'https://github.com/Hansalrl2/clipforge-studio' }
      );
      const parsed = extractJsonObject(text);
      return normalizeKit(parsed, metadata, subtitleInfo, `OpenRouter Failover (${orModel})`);
    } catch {
      // Proceed to offline fallback
    }
  }

  return {
    hooks: [
      `Wajib nonton sampai habis: ${metadata.title}`,
      `Ternyata begini detail di balik ${metadata.title}!`,
      `Jangan skip! Bagian paling penting dari ${metadata.title}`
    ],
    subtitle_id: subtitleInfo.plainText || '(Tidak ada subtitle bawaan pada video ini)',
    caption: `${metadata.title} — tonton sampai selesai dan tulis pendapatmu di komentar!`,
    deskripsi: `${metadata.title}\n\nSumber: ${metadata.uploader} (${metadata.extractor})\n${metadata.description ? metadata.description.slice(0, 500) : ''}`,
    hashtags: ['#VideoViral', '#KontenIndonesia', '#FYP', '#Reels', '#Shorts'],
    provider: 'Offline Deterministic Fallback'
  };
}

export function formatContentTxt(metadata, kit) {
  const wm = getLockedWatermark();
  const hookLines = kit.hooks.map((h, i) => `${i + 1}. ${h}`).join('\n');
  const hashtagLine = kit.hashtags.join(' ');

  return [
    '============================================================',
    'PAKET KONTEN LENGKAP',
    `Watermark  : ${wm}`,
    '============================================================',
    `Judul Asli : ${metadata.title}`,
    `Creator    : ${metadata.uploader}`,
    `Platform   : ${metadata.extractor}`,
    `Durasi     : ${metadata.duration}`,
    `URL Sumber : ${metadata.webpage_url}`,
    `Engine AI  : ${kit.provider}`,
    '',
    '------------------------------------------------------------',
    '1. TEXT HOOK (3 VARIASI)',
    '------------------------------------------------------------',
    hookLines,
    '',
    '------------------------------------------------------------',
    '2. CAPTION SIAP POSTING',
    '------------------------------------------------------------',
    kit.caption,
    '',
    '------------------------------------------------------------',
    '3. DESKRIPSI LENGKAP',
    '------------------------------------------------------------',
    kit.deskripsi,
    '',
    '------------------------------------------------------------',
    '4. 5 HASHTAG PILIHAN',
    '------------------------------------------------------------',
    hashtagLine,
    '',
    '------------------------------------------------------------',
    '5. SUBTITLE / TRANSKRIP BAHASA INDONESIA',
    '------------------------------------------------------------',
    kit.subtitle_id,
    '',
    '============================================================',
    wm,
    '============================================================',
    ''
  ].join('\n');
}
