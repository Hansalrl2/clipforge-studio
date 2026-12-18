# ⚙️ System Architecture, REST API & Security Internals

Technical reference for developers, contributors, and power users inspecting or extending **ClipForge Studio v12.0.0**.

---

## 1. System Architecture Diagram

```text
[Browser / Mobile PWA / Tablet / Desktop]
                  │
                  ▼  HTTP + SSE (HOST=0.0.0.0, PORT=3000)
            ┌───────────┐
            │ server.js │  (Zero-compile Node.js ESM HTTP Server)
            └─────┬─────┘
                  │
     ┌────────────┼────────────┬──────────────┬───────────────┐
     ▼            ▼            ▼              ▼               ▼
deviceEngine  plugins.js  downloader.js  clipper.js     aiGenerator.js
(RAM/CPU OS   (yt-dlp,    (4K MP4, 4K    (Cut, 9:16,    (Multi-Key AI,
 + Gallery     ffmpeg,     Thumb, 320k    Multi-Part,    Ollama, Local
 + Local AI)   aria2, etc) MP3, Subs)     GIF, BGM Mix)  Offline Kit)
     │
     └──► errorReporter.js (Auto-sanitized logs/last-error-report.txt)
     └──► integrity.js     (SHA-256 Lock on LICENSE + 11 Core JS Modules)
```

---

## 2. On-Device RAM/CPU Adaptive Engine (`src/deviceEngine.js`)

`src/deviceEngine.js` is **zero-dependency pure Node.js** (runs even before `npm install`) and automatically tunes resource usage to the user's hardware:

| Device RAM Tier | Total RAM | FFmpeg `-threads` | Recommended Node Heap |
| :--- | :--- | :---: | :---: |
| `low-ram` | `<= 3072 MB` | `1–2` threads | `256–1024 MB` |
| `mid-ram` | `3073–6144 MB` | `2–4` threads | `1536–2560 MB` |
| `high-ram` | `> 6144 MB` | `2–8` threads | Up to `4096 MB` |

---

## 3. REST API Reference

| Method | Endpoint | Response / Purpose |
| :--- | :--- | :--- |
| `GET` | `/api/system-stats` | JSON with `version`, `privacy`, `device` (OS distro from `/etc/os-release`, RAM, CPU, FFmpeg threads), `permissions` (Android gallery status), `plugins`, and `community` URLs. |
| `GET` | `/api/playlist` | JSON list of all 10 bundled NCS Phonk MP3 tracks with sizes & streaming URLs. |
| `GET` | `/music/<file>.mp3` | Audio stream supporting `Accept-Ranges: bytes` and HTTP `206 Partial Content`. |
| `GET` | `/api/last-error` | Latest auto-sanitized error report from `logs/last-error-report.txt`. |
| `POST` | `/api/report-client-error` | Formats a browser UI exception into a sanitized GitHub Bug Report payload. |
| `GET` | `/api/config` / `POST` | Reads or writes `config/api-keys.env` and `config/cookies.txt` locally. |
| `POST` | `/api/download` | Triggers 4K/Audio/Thumbnail/Subtitle/AI pipeline with live SSE log streaming. |
| `POST` | `/api/clip` | Triggers Auto-Clipper (cut, 9:16 crop, multi-part, GIF, BGM mix). |

---

## 4. SHA-256 Anti-Recode & GNU AGPLv3 Integrity Guard (`src/integrity.js`)

On startup, `verifyIntegrity()` computes SHA-256 checksums for **12 protected files**:
- `LICENSE` (exact GNU AGPLv3 text)
- `src/attribution.js`, `src/utils.js`, `src/deviceEngine.js`, `src/plugins.js`, `src/errorReporter.js`, `src/downloader.js`, `src/clipper.js`, `src/aiGenerator.js`, `src/zipper.js`, `index.js`, `server.js`

If any protected file is missing or tampered with, execution halts immediately with `[ANTI-RECODE ERROR]` and exit code `1`. Run `npm run verify` anytime to check integrity manually.
