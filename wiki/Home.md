<div align="center">
<img src="https://capsule-render.vercel.app/api?type=rect&color=0:070b14,50:1e1b4b,100:083344&height=120&text=CLIPFORGE%20STUDIO%20WIKI&fontSize=42&fontColor=00f0ff&fontAlignY=44&desc=Complete%20Documentation%20Portal%20%E2%80%A2%20Multi-OS%20Guides%20%E2%80%A2%20API%20%E2%80%A2%20Troubleshooting&descAlignY=76" width="100%" />

[![Web Hub](https://img.shields.io/badge/🌐_Live_Web_Hub-hansalrl2.github.io-00f0ff?style=for-the-badge)](https://hansalrl2.github.io/clipforge-studio/)
[![Repo](https://img.shields.io/badge/⭐_GitHub-Hansalrl2/clipforge--studio-7c3aed?style=for-the-badge)](https://github.com/Hansalrl2/clipforge-studio)
[![License](https://img.shields.io/badge/⚖️_License-GNU_AGPLv3-dc2626?style=for-the-badge)](https://github.com/Hansalrl2/clipforge-studio/blob/main/LICENSE)
[![Privacy](https://img.shields.io/badge/🔒_Privacy-Zero_Data_Collection-10b981?style=for-the-badge)](Community-Volunteers-and-License)
</div>

Welcome to the official **ClipForge Studio Knowledge Base** (English & Bahasa Indonesia). Unlike the concise `README.md`, this Wiki provides complete deep-dive documentation covering every OS installer, FFmpeg & 4K pipeline parameter, local RAM/CPU AI tuning, REST API endpoints, and step-by-step troubleshooting.

## 📋 Official Project Metadata & Specification

| Attribute | Value |
| :--- | :--- |
| **Software Name** | ClipForge Studio |
| **Release Version** | `v12.0.0` (Actively Maintained) |
| **Primary Category** | Cross-Platform 4K Media Downloader, 9:16 Auto-Clipper & On-Device AI Creator Studio |
| **Repository URL** | `https://github.com/Hansalrl2/clipforge-studio` |
| **Official Web Hub** | `https://hansalrl2.github.io/clipforge-studio/` *(includes endless 10-track NCS Phonk autoplay radio)* |
| **License & Copyright** | GNU Affero General Public License v3.0 (`AGPL-3.0-only`) — Copyright © 2026 **Hansalrl2** |
| **Privacy Guarantee** | 100% Zero Data Collection — all processing, cookies, API keys & AI history stay strictly on-device |
| **Security Guard** | SHA-256 Anti-Recode Integrity Guard (`src/integrity.js`) locking `LICENSE` + 11 core JS modules |
| **Supported Platforms** | Android Phone/Tablet (Termux), Kali Linux, Parrot OS, Ubuntu, Debian, Arch, Fedora, openSUSE, Alpine, WSL2, Chromebook, Windows 10/11 PC & RDP, macOS, Linux VPS (PM2), Docker |
| **Author & Official Socials** | `Hansalrl2` • YouTube/TikTok `@xihanzalidclip` • SnackVideo `@xihanzalid` • Instagram `@yoyocnkg` |

## 🗺️ Documentation Directory (Pilih Panduan)

| Page | Topics Covered (EN / ID) |
| :--- | :--- |
| **[🚀 Complete Installation Guide](Installation-Guide)** | Step-by-step setup for Android Termux (+ Gallery Permission), Kali Linux, Ubuntu, Arch, Fedora, WSL2, Chromebook, Windows PC/RDP, macOS, Linux VPS (PM2 + UFW + Nginx), and Docker. |
| **[🎬 4K Downloader & Auto-Clipper](4K-Downloader-and-Auto-Clipper)** | 4K stream-copy MP4, 4K thumbnail extraction, 320kbps EBU R128 audio, 9:16 vertical clipping, multi-part auto-split, HD GIF maker, BGM mixer, and batch queue (`config/links.txt`). |
| **[🧠 AI Content Kit & Cookies](AI-Content-Kit-and-Cookies-Setup)** | Unified `config/` setup, official multi-key Gemini/Groq/OpenRouter rotation, 100% local on-device Ollama AI, and exporting `cookies.txt` safely on PC & Android. |
| **[⚙️ Architecture, API & Security](Architecture-API-and-Security)** | System architecture diagram, adaptive RAM/CPU thread engine (`deviceEngine.js`), universal plugin detector (`plugins.js`), full REST API reference, and SHA-256 Anti-Recode internals. |
| **[🛠️ Troubleshooting & FAQ](Troubleshooting-and-FAQ)** | Solutions for 12+ common issues (Android Gallery sync, Kali Linux PEP 668, VPS firewall, OOM on low-RAM phones, Git push conflicts) + 1-click sanitized Bug Report guide. |
| **[🤝 Volunteers, Community & License](Community-Volunteers-and-License)** | How to join as an open-source volunteer, GitHub Discussions & Bug Report rooms, GNU AGPLv3 copyright summary, and voluntary QRIS support. |

## 📊 Platform Compatibility Matrix

| Platform | Installer Script | Output Folder | Auto Gallery / Service |
| :--- | :--- | :--- | :--- |
| **Android Phone & Tablet (Termux)** | `bash setup-termux.sh` | `/storage/emulated/0/Download/ClipForge` | `termux-setup-storage` + `termux-media-scan` |
| **Kali Linux / Parrot / Ubuntu / Debian** | `bash setup-linux.sh` | `~/Downloads/ClipForge` | Auto `apt-get` + PEP 668 `yt-dlp` |
| **Arch / Fedora / openSUSE / Alpine** | `bash setup-linux.sh` | `~/Downloads/ClipForge` | Auto `pacman` / `dnf` / `zypper` / `apk` |
| **Windows 10/11 PC & Windows RDP** | `setup-windows.bat` | `%USERPROFILE%\Downloads\ClipForge` | Auto `winget` + `start-windows.bat` |
| **macOS (Apple Silicon & Intel)** | `bash setup-macos.sh` | `~/Downloads/ClipForge` | Auto Homebrew (`node`, `ffmpeg`, `yt-dlp`, `aria2`) |
| **Linux VPS (24/7 Cloud)** | `bash setup-vps.sh` | `~/Downloads/ClipForge` | PM2 daemon + `HOST=0.0.0.0:3000` |
| **Docker / Container** | `docker compose up -d` | `./output/ClipForge` | Isolated Node 20 + FFmpeg + yt-dlp image |

---
<div align="center">
  <h3>☕ Donasi Sukarela — ClipForge Studio 100% Gratis Selamanya</h3>
  <img src="https://raw.githubusercontent.com/Hansalrl2/clipforge-studio/main/assets/qris-donate.png" alt="QRIS CV HANSALRL DIGITAL CLOUD" width="230" /><br/>
  <sub><b>CV HANSALRL DIGITAL CLOUD</b> • Official Watermark: Copyright © 2026 <b>Hansalrl2</b> (<code>@xihanzalidclip</code>) • GNU AGPLv3</sub>
</div>
