/**
 * ============================================================================
 *  CLIPFORGE STUDIO v15.0.0 — Free AI Music & Procedural Beat Generator
 *  Author  : Hansalrl2 (@xihanzalidclip)
 *  Repo    : https://github.com/Hansalrl2/clipforge-studio
 *  License : AGPL-3.0-only | Copyright (C) 2026 Hansalrl2
 * ============================================================================
 */
import fs from 'fs';
import path from 'path';
import { execFile } from 'child_process';
import { promisify } from 'util';
import NodeID3 from 'node-id3';
import { resolveOutputRoot, makeSafeSlug } from './utils.js';

const execFileAsync = promisify(execFile);

const SYNTH_PRESETS = {
  phonk: {
    label: 'Dark Phonk 140 BPM (Offline Synth)',
    expr: '0.45*sin(2*PI*55*t)*exp(-4*mod(t,0.428)) + 0.25*sin(2*PI*440*t)*exp(-14*mod(t,0.214)) + 0.18*sin(2*PI*587.33*t)*exp(-16*mod(t+0.107,0.428))'
  },
  lofi: {
    label: 'Lo-Fi Chill Study Beat (Offline Synth)',
    expr: '0.32*sin(2*PI*220*t)*sin(2*PI*0.5*t) + 0.22*sin(2*PI*277.18*t) + 0.20*sin(2*PI*329.63*t) + 0.15*sin(2*PI*65*t)*exp(-5*mod(t,0.75))'
  },
  cinematic: {
    label: 'Dark Cinematic Drone (Offline Synth)',
    expr: '0.40*sin(2*PI*55*t) + 0.28*sin(2*PI*82.41*t)*(0.5+0.5*sin(2*PI*0.2*t)) + 0.18*sin(2*PI*110*t)*(0.5+0.5*cos(2*PI*0.15*t))'
  },
  trap: {
    label: '808 Trap Energy Loop (Offline Synth)',
    expr: '0.50*sin(2*PI*48*t)*exp(-3.5*mod(t,0.5)) + 0.20*sin(2*PI*196*t)*exp(-18*mod(t,0.125)) + 0.16*sin(2*PI*233.08*t)*exp(-10*mod(t+0.25,0.5))'
  }
};

export function listMusicPresets() {
  return Object.entries(SYNTH_PRESETS).map(([id, p]) => ({ id, label: p.label }));
}

/**
 * Generates copyright-free AI Music:
 * 1. If HF_API_KEY is configured, calls HuggingFace Free Inference API (facebook/musicgen-small).
 * 2. Automatically falls back to 100% Free & Offline FFmpeg Procedural Beat Synth so it works on ANY device!
 */
export async function generateFreeAiMusic({ prompt = 'dark phonk beat', preset = 'phonk', durationSec = 15 } = {}) {
  const dur = Math.max(5, Math.min(60, Number(durationSec) || 15));
  const outDir = path.join(resolveOutputRoot(), 'AI_Music');
  fs.mkdirSync(outDir, { recursive: true });
  const slug = makeSafeSlug(prompt || preset, 36);
  const outMp3 = path.join(outDir, `${slug}.mp3`);
  const hfKey = (process.env.HF_API_KEY || '').trim();

  // Engine 1: HuggingFace Free MusicGen API (when user provides free HF_API_KEY)
  if (hfKey) {
    try {
      const model = process.env.HF_MUSIC_MODEL || 'facebook/musicgen-small';
      const resp = await fetch(`https://api-inference.huggingface.co/models/${model}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${hfKey}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ inputs: prompt || 'dark phonk bass beat 140 bpm' })
      });
      if (resp.ok) {
        const arrBuf = await resp.arrayBuffer();
        const rawWav = path.join(outDir, `${slug}_raw.wav`);
        fs.writeFileSync(rawWav, Buffer.from(arrBuf));
        await execFileAsync('ffmpeg', [
          '-y', '-i', rawWav, '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11',
          '-c:a', 'libmp3lame', '-b:a', '320k', outMp3
        ]);
        fs.unlinkSync(rawWav);
        NodeID3.write({
          title: prompt || 'ClipForge AI Music',
          artist: 'ClipForge Studio AI (Hansalrl2)',
          album: 'ClipForge Studio v15.0.0 — GNU AGPLv3',
          comment: { language: 'eng', text: 'Generated free via HuggingFace MusicGen in ClipForge Studio' }
        }, outMp3);
        return { engine: 'HuggingFace MusicGen (Free API)', file: outMp3, durationSec: dur };
      }
    } catch {
      // Seamless fallback to offline synth below
    }
  }

  // Engine 2: 100% Free & Offline FFmpeg Procedural Beat Synth (zero API key required!)
  const chosen = SYNTH_PRESETS[preset] || SYNTH_PRESETS.phonk;
  await execFileAsync('ffmpeg', [
    '-y',
    '-f', 'lavfi',
    '-i', `aevalsrc='${chosen.expr}':s=44100:d=${dur}`,
    '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11',
    '-c:a', 'libmp3lame',
    '-b:a', '320k',
    outMp3
  ]);

  NodeID3.write({
    title: `${prompt || chosen.label}`,
    artist: 'ClipForge Studio Synth (Hansalrl2)',
    album: 'ClipForge Studio v15.0.0 — GNU AGPLv3',
    comment: { language: 'eng', text: '100% Free Offline Procedural Music — github.com/Hansalrl2/clipforge-studio' }
  }, outMp3);

  return { engine: `Offline FFmpeg Synth (${chosen.label})`, file: outMp3, durationSec: dur };
}
