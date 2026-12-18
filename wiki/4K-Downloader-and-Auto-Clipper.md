# 🎬 4K Downloader & Auto-Clipper Studio Manual

Master every media processing pipeline built into **ClipForge Studio v12.0.0**.

---

## 1. 4K Ultra HD Stream-Copy Engine (`src/downloader.js`)

- **Zero-Loss Stream-Copy:** ClipForge Studio instructs `yt-dlp` and `ffmpeg` to fetch the highest available video stream (up to **2160p 4K** when the source platform provides non-DRM 4K) + best audio and mux them into `.mp4` using `-c copy`. Because it avoids slow CPU re-encoding, downloads complete in seconds even on entry-level Android phones.
- **What Gets Packaged Inside Your Auto-ZIP (`Downloads/ClipForge/`):**
  - `video_4k.mp4` — Highest resolution MP4 stream
  - `thumbnail_4k.jpg` — Maximum-resolution source thumbnail
  - `audio_320kbps.mp3` — Mastered 320kbps MP3 normalized with **EBU R128 `loudnorm`**
  - `subtitle_indonesia.srt` & `subtitle_indonesia.txt` — Clean Indonesian subtitles (when available or AI-translated)
  - `konten_lengkap.txt` — AI-generated 3 Viral Hooks, Caption, Description, and 5 Hashtags

---

## 2. ✂️ Auto-Clipper Studio (`src/clipper.js`)

Built for TikTok, YouTube Shorts, Instagram Reels, and SnackVideo clippers:

| Mode | What It Produces | Best Use Case |
| :--- | :--- | :--- |
| **Exact Timestamp Cut (`original`)** | Cuts `start` → `end` keeping original aspect ratio | Landscape highlights, gaming moments, podcast clips |
| **9:16 Vertical Center-Crop** | Crops 16:9 video cleanly to `1080x1920` (9:16) vertical frame | TikTok, Reels, YouTube Shorts, SnackVideo |
| **Auto-Split Multi-Part** | Splits a long episode/movie into equal `N`-second parts (e.g. 60s parts) | Drama/Dracin series, movie recaps, multi-part clips |
| **HD Animated GIF Maker** | 2-pass FFmpeg `palettegen` + `paletteuse` high-color GIF | Memes, reactions, GitHub README demos |
| **FFmpeg BGM Audio Mixer** | Blends background music (including any of the 10 bundled NCS Phonk tracks) underneath speech at balanced dB | High-retention Phonk edits & motivational clips |

---

## 3. 📦 Batch Download Queue (`config/links.txt`)

To process multiple URLs automatically while you sleep or work:
1. Open `config/links.txt` and paste one video URL per line (lines starting with `#` are ignored).
2. Run the CLI mode (`npm run cli`) and choose **Batch Queue** — ClipForge processes each link sequentially to keep RAM usage low and zips every completed package neatly into `Downloads/ClipForge/`.

---

## 4. 🎧 Built-In 10-Track Endless NCS Phonk Radio

ClipForge Studio bundles 10 Copyright-Free NCS Phonk MP3 tracks inside `public/music/` that play automatically in an infinite loop inside:
- The local **Web App Studio** (`http://localhost:3000`)
- The **[Official Web Hub (GitHub Pages)](https://hansalrl2.github.io/clipforge-studio/)**

All tracks support Play/Pause, Next/Previous, Shuffle, Track Jump, Volume control, and HTTP 206 byte-range scrubbing.
