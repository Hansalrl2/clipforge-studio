# 🛠️ Troubleshooting & FAQ (EN & ID)

Quick fixes for the most common setup and runtime issues across Android, Kali Linux, Windows, macOS, and VPS.

---

## Common Issues & Exact Fixes

| Problem / Error | Cause | Exact Fix |
| :--- | :--- | :--- |
| **Video 4K tidak muncul di Galeri HP/Tablet Android** | Izin penyimpanan Termux belum aktif atau belum di-scan MediaStore | Jalankan `termux-setup-storage` lalu klik **Izinkan**, instal `pkg install termux-api`, lalu cek folder `Download/ClipForge` di File Manager. |
| **`pip3: error: externally-managed-environment` (Kali Linux / Debian 12 / Ubuntu 24)** | Kebijakan Python PEP 668 | Jalankan `bash setup-linux.sh` (otomatis memakai `--break-system-packages` atau `sudo apt-get install -y yt-dlp`). |
| **`yt-dlp` error 403 / Sign in to confirm you're not a bot** | Video butuh sesi login / batasan umur | Ekspor `cookies.txt` dari browser lalu simpan ke `config/cookies.txt`, dan update `yt-dlp` via `pip install -U yt-dlp`. |
| **Port 3000 tidak bisa dibuka dari luar VPS / RDP** | Firewall memblokir port `3000` | Di Ubuntu/Debian VPS jalankan `sudo ufw allow 3000/tcp`. Di Windows RDP buka *Windows Defender Firewall → Inbound Rules → Allow TCP 3000*. |
| **HP RAM kecil terasa berat saat potong video** | Terlalu banyak aplikasi latar belakang | ClipForge otomatis membatasi thread FFmpeg (`1–2` thread di tier `low-ram`). Tutup aplikasi berat lain saat proses clipping 9:16. |
| **`[ANTI-RECODE ERROR] Integrity check failed`** | File inti JS atau `LICENSE` berubah/rusak | Jangan edit file di luar `config/`. Pulihkan file asli dengan `git checkout -- .` atau clone ulang dari `https://github.com/Hansalrl2/clipforge-studio`. |
| **Foto QRIS / GIF di README GitHub tidak muncul** | Folder `assets/` belum ikut ter-push ke branch `main` | Jalankan `bash push-github.sh` (v12.0.0+ otomatis memaksa staging `assets/`, `docs/`, dan `public/music/`). |
| **Website `hansalrl2.github.io/clipforge-studio/` tampil 404** | GitHub Pages belum diaktifkan di Settings repo | Buka *Repo Settings → Pages → Source* lalu pilih **GitHub Actions** (atau branch `main` folder `/docs`), tunggu 1–2 menit. |

---

## 🐛 How to Report a Bug (Auto-Sanitized Error Log)

If you encounter a new bug:
1. Open the Web App (`http://localhost:3000`) and click **🐛 Salin Log & Lapor Bug** at the top bar *(or open `logs/last-error-report.txt` directly)*.
2. Click **📋 Salin Log Error** — all Gemini/Groq/OpenRouter keys, GitHub tokens, and local usernames are **automatically redacted** (`[REDACTED_GEMINI_KEY]`, `[USER]`).
3. Paste the log into our **[GitHub Bug Report Room](https://github.com/Hansalrl2/clipforge-studio/issues/new?template=bug_report.yml)** or ask in **[Community Discussions](https://github.com/Hansalrl2/clipforge-studio/discussions)**.
