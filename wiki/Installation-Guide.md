# 🚀 Complete Multi-OS Installation Guide (EN & ID)

ClipForge Studio v12.0.0 runs natively across phones, tablets, desktops, RDPs, and cloud servers. You can use the **1-Click Auto-Detect Installer** (`bash setup-universal.sh`) on Termux, Linux, and macOS, or follow the dedicated OS guide below.

---

## 🚀 Full 1-Line Copy-Paste Install (Untuk Pemula — Dari Nol Sampai Jalan!)

Cukup salin **1 baris perintah** sesuai perangkat kamu, tempel di terminal, lalu tekan **Enter** (otomatis instal `git`, `node`, `ffmpeg`, `yt-dlp`, semua plugin, dan langsung membuka studio di `http://localhost:3000`):

### 📱 Android HP & Tablet (Termux)
```bash
pkg update -y && pkg upgrade -y && pkg install -y git && git clone https://github.com/Hansalrl2/clipforge-studio.git && cd clipforge-studio && bash setup-termux.sh && ./start.sh
```

### 🐉 Kali Linux / Parrot OS / Ubuntu / Debian / WSL2 / Chromebook
```bash
sudo apt-get update -y && sudo apt-get install -y git && git clone https://github.com/Hansalrl2/clipforge-studio.git && cd clipforge-studio && bash setup-linux.sh && ./start.sh
```

### 🐧 Arch Linux / Manjaro
```bash
sudo pacman -Sy --noconfirm git && git clone https://github.com/Hansalrl2/clipforge-studio.git && cd clipforge-studio && bash setup-linux.sh && ./start.sh
```

### 🎩 Fedora / RHEL / Rocky Linux
```bash
sudo dnf install -y git && git clone https://github.com/Hansalrl2/clipforge-studio.git && cd clipforge-studio && bash setup-linux.sh && ./start.sh
```

### 💻 Windows 10/11 PC & Windows RDP (PowerShell)
```powershell
winget install -e --id Git.Git --accept-source-agreements --accept-package-agreements; git clone https://github.com/Hansalrl2/clipforge-studio.git; cd clipforge-studio; .\setup-windows.bat; .\start-windows.bat
```

### 🍎 macOS (Apple Silicon M1–M4 & Intel)
```bash
git clone https://github.com/Hansalrl2/clipforge-studio.git && cd clipforge-studio && bash setup-macos.sh && ./start.sh
```

### 🖥️ Linux VPS (Ubuntu / Debian — 24 Jam via PM2 + Buka Port 3000)
```bash
sudo apt-get update -y && sudo apt-get install -y git && git clone https://github.com/Hansalrl2/clipforge-studio.git && cd clipforge-studio && bash setup-vps.sh && sudo ufw allow 3000/tcp
```


### ⏱️ Mode Jalan 24 Jam (Background Auto-Restart) & 🔄 Update Langsung Tanpa Clone Manual
```bash
bash start-24h.sh       # Jalan 24 jam di latar belakang (Termux Wake-Lock / PM2 / Auto-Restart)
bash stop-24h.sh        # Hentikan mode 24 jam kapan saja
bash update.sh          # Update langsung ke versi terbaru dari GitHub (config/ tetap aman, tanpa clone manual!)
```
*(Di Windows PC/RDP, jalankan `start-24h-windows.bat` untuk mode 24 jam auto-restart.)*

### 🐳 Docker / Cloud
```bash
git clone https://github.com/Hansalrl2/clipforge-studio.git && cd clipforge-studio && docker compose up -d
```

---

## 1. 📱 Android Phone & Tablet (Termux — All Devices Including Low-RAM)

1. Download and install the latest **Termux** APK from official [F-Droid](https://f-droid.org/packages/com.termux/) or GitHub Releases *(avoid outdated Google Play builds)*.
2. Open Termux and run:
   ```bash
   pkg update -y && pkg install -y git
   git clone https://github.com/Hansalrl2/clipforge-studio.git
   cd clipforge-studio
   bash setup-termux.sh
   ```
3. **Gallery & Storage Permission (Penting!):** When Android pops up *"Allow Termux to access photos, media, and files?"*, tap **Allow (Izinkan)**. If you accidentally tapped Deny, re-run `termux-setup-storage` anytime.
4. Launch the studio:
   ```bash
   ./start.sh
   ```
5. Open **`http://localhost:3000`** in Chrome, tap **🔔 Izin Notif & Galeri**, then tap the Chrome three-dot menu → **Add to Home Screen (Tambahkan ke Layar Utama)** so it opens full-screen like a native app!

---

## 2. 🐉 Kali Linux, Parrot OS, Ubuntu, Debian, Arch, Fedora, WSL2 & Chromebook

`setup-linux.sh` automatically detects your package manager (`apt-get`, `pacman`, `dnf`, `zypper`, or `apk`), detects whether you are running as `root` or a standard user (`sudo`), and handles Debian/Kali Python PEP 668 (`--break-system-packages`) cleanly:

```bash
git clone https://github.com/Hansalrl2/clipforge-studio.git
cd clipforge-studio
bash setup-linux.sh
./start.sh
```

- **Kali Linux / Parrot OS note:** If `pip3` reports `externally-managed-environment`, `setup-linux.sh` automatically passes `--break-system-packages` and falls back to `apt-get install -y yt-dlp` if needed.
- **WSL2 (Windows Subsystem for Linux):** After running `./start.sh`, open `http://localhost:3000` directly in your Windows browser (Chrome/Edge).

---

## 3. 💻 Windows 10/11 PC & Windows RDP

1. Install [Git for Windows](https://git-scm.com/download/win) if not already installed.
2. Open **Command Prompt** or **PowerShell**:
   ```bat
   git clone https://github.com/Hansalrl2/clipforge-studio.git
   cd clipforge-studio
   setup-windows.bat
   ```
3. Double-click **`start-windows.bat`** — it automatically opens `http://localhost:3000` in your default browser and binds to `0.0.0.0:3000`.
4. **Remote Access on Windows RDP (Optional):** To access the studio from outside your RDP via `http://<RDP-IP>:3000`, allow inbound TCP port `3000` in *Windows Defender Firewall → Inbound Rules*.

---

## 4. 🍎 macOS (Apple Silicon M1/M2/M3/M4 & Intel)

```bash
git clone https://github.com/Hansalrl2/clipforge-studio.git
cd clipforge-studio
bash setup-macos.sh
./start.sh
```
This installs Homebrew (if missing), Node.js, FFmpeg, `yt-dlp`, and `aria2`, then starts the local studio on `http://localhost:3000`.

---

## 5. 🖥️ Linux VPS (Ubuntu / Debian — 24/7 Production with PM2)

```bash
git clone https://github.com/Hansalrl2/clipforge-studio.git
cd clipforge-studio
bash setup-vps.sh
sudo ufw allow 3000/tcp
```
Useful PM2 management commands on your VPS:
```bash
pm2 status                    # Check running status & RAM usage
pm2 logs clipforge-studio     # View live logs
pm2 restart clipforge-studio  # Restart server
```

---

## 6. 🐳 Docker & Docker Compose

```bash
git clone https://github.com/Hansalrl2/clipforge-studio.git
cd clipforge-studio
docker compose up -d
```
Your `./config` and `./output` directories are mounted as persistent volumes so updates never erase your keys or downloads.

---

## 🔄 Updating to the Latest Version

Run the built-in updater inside your `clipforge-studio` folder:
```bash
bash update.sh
```

---
<div align="center">
  <h3>☕ Donasi Sukarela — ClipForge Studio 100% Gratis Selamanya</h3>
  <img src="https://raw.githubusercontent.com/Hansalrl2/clipforge-studio/main/assets/qris-donate.png" alt="QRIS CV HANSALRL DIGITAL CLOUD" width="230" /><br/>
  <sub><b>CV HANSALRL DIGITAL CLOUD</b> • Official Watermark: Copyright © 2026 <b>Hansalrl2</b> (<code>@xihanzalidclip</code>) • GNU AGPLv3</sub>
</div>
