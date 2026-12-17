<div align="center">
<img src="https://capsule-render.vercel.app/api?type=rect&color=0:070b14,50:1e1b4b,100:083344&height=115&text=CLIPFORGE%20STUDIO%20DOCS&fontSize=40&fontColor=00f0ff&fontAlignY=45&desc=Official%20Knowledge%20Base%20%E2%80%A2%20Architecture%20%E2%80%A2%20Multi-OS%20Playbook%20%E2%80%A2%20API%20%26%20FAQ&descAlignY=76" width="100%" />

[![Web Hub](https://img.shields.io/badge/🌐_Live_Web_Hub-hansalrl2.github.io-00f0ff?style=flat-square)](https://hansalrl2.github.io/clipforge-studio/)
[![Repo](https://img.shields.io/badge/⭐_Repository-Hansalrl2/clipforge--studio-7c3aed?style=flat-square)](https://github.com/Hansalrl2/clipforge-studio)
[![Discussions](https://img.shields.io/badge/💬_Discussions-Community_Room-10b981?style=flat-square)](https://github.com/Hansalrl2/clipforge-studio/discussions)
[![Bug Report](https://img.shields.io/badge/🐛_Report_Bug-Paste_Error_Log-ef4444?style=flat-square)](https://github.com/Hansalrl2/clipforge-studio/issues/new?template=bug_report.yml)
[![License](https://img.shields.io/badge/⚖️_License-GNU_AGPLv3-dc2626?style=flat-square)](https://github.com/Hansalrl2/clipforge-studio/blob/main/LICENSE)
</div>

---

## 📋 Project Metadata & Technical Specification

| Metadata Key | Official Value |
| :--- | :--- |
| **Software Name** | ClipForge Studio |
| **Current Release** | `v6.2.0` (Actively Maintained) |
| **Category** | Open-Source Cross-Platform 4K Media Downloader, 9:16 Auto-Clipper & On-Device AI Studio |
| **Canonical Repository** | `https://github.com/Hansalrl2/clipforge-studio` |
| **Official Web Hub** | `https://hansalrl2.github.io/clipforge-studio/` *(includes endless 10-track NCS Phonk autoplay player)* |
| **License & Copyright** | GNU Affero General Public License v3.0 (`AGPL-3.0-only`) — Copyright © 2026 **Hansalrl2** |
| **Privacy Architecture** | 100% Zero Data Collection (Local On-Device RAM/CPU Processing & Local AI History) |
| **Supported Operating Systems** | Android Phone/Tablet (Termux), Kali Linux, Parrot OS, Ubuntu, Debian, Arch, Fedora, openSUSE, Alpine, WSL2, Chromebook, Windows 10/11 PC & RDP, macOS, Linux VPS, Docker |
| **Runtime & Plugins** | Node.js 18+/20+, `yt-dlp`, `ffmpeg`, `ffprobe`, optional `aria2c`, `ollama`, `pm2`, `termux-api` |
| **Maintainer & Socials** | `Hansalrl2` • YT/TikTok `@xihanzalidclip` • SnackVideo `@xihanzalid` • IG `@yoyocnkg` |

## 🧭 Table of Contents

1. [System Architecture & On-Device RAM/CPU Engine](#1-system-architecture--on-device-ramcpu-engine)
2. [Step-by-Step Multi-OS Installation Playbook (EN & ID)](#2-step-by-step-multi-os-installation-playbook)
3. [Unified `config/` Folder, Cookies & Multi-Key / Local Ollama AI](#3-unified-config-folder-cookies--multi-key--local-ollama-ai)
4. [REST API Reference, Endpoints & Output Structure](#4-rest-api-reference-endpoints--output-structure)
5. [Troubleshooting, Error Log Export & FAQ](#5-troubleshooting-error-log-export--faq)
6. [Volunteers, Pull Requests & GNU AGPLv3 Integrity Guard](#6-volunteers-pull-requests--gnu-agplv3-integrity-guard)

---

## 1. System Architecture & On-Device RAM/CPU Engine

ClipForge Studio is engineered as a **zero-compile, local-first workstation** so zero server load is placed on the developer and zero user data ever leaves the user's device:

```text
[User Browser / PWA / Mobile / Desktop]  <-->  http://localhost:3000 (server.js)
        │
        ├── src/deviceEngine.js   --> Reads local RAM, CPU cores, /etc/os-release & Gallery permissions
        ├── src/plugins.js        --> Auto-detects yt-dlp, ffmpeg, ffprobe, aria2c, ollama, pm2
        ├── src/downloader.js     --> 4K stream-copy MP4, 4K thumbnail, 320kbps EBU R128 MP3, subtitles
        ├── src/clipper.js        --> Timestamp cut, 9:16 vertical crop, multi-part split, HD GIF, BGM mix
        ├── src/aiGenerator.js    --> Local Ollama AI + official multi-key Gemini/Groq/OpenRouter + offline fallback
        ├── src/errorReporter.js  --> Auto-sanitized crash logs (logs/last-error-report.txt)
        └── src/integrity.js      --> SHA-256 Anti-Recode Guard (locks LICENSE + 11 core JS modules)
```

- **Adaptive Memory & Thread Scaling:** `getDeviceProfile()` classifies the host into `low-ram` (`<=3 GB`), `mid-ram` (`<=6 GB`), or `high-ram` (`>6 GB`) and scales FFmpeg `-threads` (`1–8`) automatically so entry-level Android phones never crash from OOM while PCs/VPS servers render at full speed.
- **Built-In Autoplay Audio Engine:** The 10 Copyright-Free NCS Phonk MP3 tracks live in `public/music/` and stream with HTTP 206 Range support inside the local Web App (`http://localhost:3000`) and the [Official Web Hub](https://hansalrl2.github.io/clipforge-studio/).

---

## 2. Step-by-Step Multi-OS Installation Playbook

### 📱 Android Phone & Tablet (Termux + Gallery Permission)
1. Install **Termux** from official F-Droid / GitHub Releases (avoid outdated Play Store builds).
2. Run:
   ```bash
   pkg update -y && pkg install -y git
   git clone https://github.com/Hansalrl2/clipforge-studio.git
   cd clipforge-studio
   bash setup-termux.sh
   ```
3. Tap **Allow (Izinkan)** when Android prompts for Storage/Gallery access (`termux-setup-storage`).
4. Start with `./start.sh`, open `http://localhost:3000` in Chrome, tap **🔔 Izin Notif & Galeri**, and add to Home Screen. Saved 4K videos are indexed via `termux-media-scan` into `/storage/emulated/0/Download/ClipForge`.

### 🐉 Kali Linux / Parrot OS / Ubuntu / Debian / Arch / Fedora / WSL2 / Chromebook
```bash
git clone https://github.com/Hansalrl2/clipforge-studio.git
cd clipforge-studio
bash setup-linux.sh
./start.sh
```
`setup-linux.sh` automatically detects `apt-get`, `pacman`, `dnf`, `zypper`, or `apk`, handles root vs. `sudo`, and installs `yt-dlp` safely with `--break-system-packages` on Kali/Debian PEP 668 environments.

### 💻 Windows 10/11 PC & Windows RDP
1. Install Git for Windows if not present.
2. Run `git clone https://github.com/Hansalrl2/clipforge-studio.git && cd clipforge-studio`.
3. Double-click `setup-windows.bat` (installs Node.js LTS, FFmpeg, yt-dlp via `winget`), then launch `start-windows.bat`. Output saves to `%USERPROFILE%\Downloads\ClipForge`.

### 🍎 macOS (Apple Silicon & Intel)
```bash
git clone https://github.com/Hansalrl2/clipforge-studio.git && cd clipforge-studio
bash setup-macos.sh && ./start.sh
```

### 🖥️ Linux VPS (24/7 PM2) & Docker
- **VPS (Ubuntu/Debian):** `bash setup-vps.sh` then open firewall `sudo ufw allow 3000/tcp` and browse `http://<VPS-IP>:3000`.
- **Docker:** `docker compose up -d` (persists `./config` and `./output` volumes).

---

## 3. Unified `config/` Folder, Cookies & Multi-Key / Local Ollama AI

All user-owned files stay in `./config/` (strictly `.gitignore`-protected and excluded from SHA-256 locking):

| File | Purpose |
| :--- | :--- |
| `config/api-keys.env` | Comma-separated official keys (`GEMINI_API_KEYS=key1,key2`), optional `GROQ_API_KEY`, `OPENROUTER_API_KEY`, `PORT`, `HOST`, `OUTPUT_DIR`. |
| `config/cookies.txt` | Optional Netscape-format cookies exported via browser extension for age-restricted or login-gated media. |
| `config/links.txt` | Batch download queue (one URL per line, `#` for comments). |

- **100% Local AI History:** Generated hooks, captions, and descriptions are saved only on your device under `local-data/ai-history/history.jsonl` (`.gitignore`-protected).

---

## 4. REST API Reference, Endpoints & Output Structure

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/system-stats` | Live device OS distro, total/free RAM, CPU cores, FFmpeg threads, active plugins, and gallery permission status. |
| `GET` | `/api/playlist` | Metadata & streaming URLs for the 10 bundled NCS Phonk tracks. |
| `GET` | `/music/<file>.mp3` | HTTP 206 Byte-Range audio streaming for instant scrubbing & endless looping. |
| `GET` | `/api/last-error` | Returns the latest auto-sanitized error log (`logs/last-error-report.txt`). |
| `POST` | `/api/report-client-error` | Captures UI errors, redacts sensitive tokens/paths, and formats a copyable GitHub Bug Report. |

---

## 5. Troubleshooting, Error Log Export & FAQ

| Issue | Fix |
| :--- | :--- |
| **Video doesn't appear in Android Gallery** | Run `termux-setup-storage`, tap Allow, and verify `termux-api` is installed (`pkg install termux-api`). |
| **`pip3: externally-managed-environment` on Kali/Ubuntu** | Run `bash setup-linux.sh` (automatically applies `--break-system-packages` or `apt-get install yt-dlp`). |
| **Port 3000 unreachable on VPS/RDP** | Ensure `HOST=0.0.0.0` and allow TCP port `3000` in UFW / Windows Defender Firewall / Cloud Security Group. |
| **`[ANTI-RECODE ERROR]` on startup** | A protected core JS file or `LICENSE` was modified. Restore clean files via `git checkout -- .` or re-clone from `https://github.com/Hansalrl2/clipforge-studio`. |
| **Found another bug?** | Click **🐛 Salin Log & Lapor Bug** in the Web App (or copy `logs/last-error-report.txt`) and post it in the **[Bug Report Room](https://github.com/Hansalrl2/clipforge-studio/issues/new?template=bug_report.yml)**. |

---

## 6. Volunteers, Pull Requests & GNU AGPLv3 Integrity Guard

- **Zero Data Collection:** ClipForge Studio never collects telemetry, cookies, API keys, or AI chat history.
- **Volunteers Wanted:** Developers, UI designers, translators, and testers are welcome to coordinate in **[GitHub Discussions](https://github.com/Hansalrl2/clipforge-studio/discussions)** and submit Pull Requests.
- **Copyright & License:** Protected under **GNU AGPLv3 (`AGPL-3.0-only`)**, Copyright © 2026 **Hansalrl2**.
