PANDUAN CEPAT FOLDER config/ (CLIPFORGE STUDIO v12.0.0)
======================================================

1. MODE ZERO-TOKEN (TANPA API KEY):
   ClipForge Studio SUDAH BISA JALAN LANGSUNG tanpa mengisi token apa pun!
   AI Analysis otomatis memakai Free Keyless AI + Smart Offline Viral Analyzer,
   dan AI Music otomatis memakai Offline FFmpeg Synth (320kbps MP3).

2. config/api-keys.env (OPSIONAL — UNTUK GEMINI / GROQ / HF PRO):
   Salin dari config/api-keys.env.example atau langsung isi lewat Web App
   di http://localhost:3000 -> tab Config!
   Terminal Termux:
     cp config/api-keys.env.example config/api-keys.env
     nano config/api-keys.env

3. config/cookies.txt (HASIL EXPORT "Get cookies.txt LOCALLY"):
   Dipakai untuk download video YouTube/TikTok/IG yang butuh login atau anti-bot.
   Cara pasang:
   - Export cookies format Netscape dari ekstensi "Get cookies.txt LOCALLY"
     (di Chrome PC, Kiwi Browser, atau Mises Browser Android).
   - Cara 1 (Paling Gampang): Buka http://localhost:3000 -> tab Config ->
     tempel isi cookies.txt lalu klik Simpan.
   - Cara 2 (Lewat Termux):
     cp /sdcard/Download/cookies.txt ~/clipforge-studio/config/cookies.txt

4. config/links.txt -> Daftar URL untuk Mode Batch (1 URL per baris).
5. config/bgm.mp3   -> (Opsional) Lagu MP3 custom tambahan.

Semua file rahasia (api-keys.env, cookies.txt) sudah masuk .gitignore (aman dari GitHub).
