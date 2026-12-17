# 🧠 AI Content Kit, Local Ollama & Cookies Setup

All user credentials live inside a single `.gitignore`-protected folder: **`config/`**. Because `config/` is excluded from Git and excluded from the SHA-256 core code lock, you can edit your keys and cookies freely anytime without triggering `[ANTI-RECODE ERROR]`.

---

## 1. Unified `config/` Folder Structure

| File | Required? | Purpose |
| :--- | :---: | :--- |
| `config/api-keys.env` | Optional | Stores your official Gemini/Groq/OpenRouter API keys, `PORT`, `HOST`, and custom `OUTPUT_DIR`. |
| `config/cookies.txt` | Optional | Netscape-format browser cookies for age-restricted or login-required videos. |
| `config/links.txt` | Optional | Batch URL queue (one URL per line). |

---

## 2. Official Multi-Key Gemini Rotation & Provider Failover

In `config/api-keys.env` (or directly in the Web App **Config** tab), you can supply multiple official free API keys separated by commas:

```env
PORT=3000
HOST=0.0.0.0
GEMINI_API_KEYS=your_key_1,your_key_2,your_key_3
GEMINI_MODELS=gemini-2.5-flash,gemini-2.5-flash-lite,gemini-2.0-flash,gemini-2.0-flash-lite
GROQ_API_KEY=optional_groq_key
GROQ_MODEL=llama-3.3-70b-versatile
OPENROUTER_API_KEY=optional_openrouter_key
OPENROUTER_MODEL=google/gemini-2.0-flash-exp:free
```

**How failover works:**
1. Rotates across all keys in `GEMINI_API_KEYS` and models in `GEMINI_MODELS` if a quota limit (`429`) is hit.
2. Falls back to `GROQ_API_KEY` or `OPENROUTER_API_KEY` if configured.
3. Falls back to the built-in **Deterministic Offline Content Generator** if you have zero API keys or no internet access.

---

## 3. 100% On-Device Local AI with Ollama (Uses Your Own RAM/CPU)

If you want AI generation running **100% locally on your PC, Mac, or VPS RAM/CPU** with zero cloud API keys:
1. Install [Ollama](https://ollama.com) on your computer or VPS.
2. Pull a lightweight model suited to your RAM:
   ```bash
   ollama pull llama3.2:3b   # Lightweight (~2 GB RAM)
   # or:
   ollama pull qwen2.5:7b    # High quality (~5 GB RAM)
   ```
3. ClipForge's Plugin Detector (`src/plugins.js`) automatically detects Ollama in `/api/system-stats`.

---

## 4. How to Export `cookies.txt` Safely

1. **On PC (Chrome / Brave / Edge):** Install the open-source extension *"Get cookies.txt LOCALLY"*, open the target video site while logged in, click Export, and save the file to `config/cookies.txt`.
2. **On Android:** Use Kiwi Browser or Firefox with a Netscape cookie exporter extension, or paste the cookie text directly into the **Config** tab inside `http://localhost:3000`.
3. **Privacy Warning:** Never share your `config/cookies.txt` or `config/api-keys.env` publicly. ClipForge's `.gitignore` automatically prevents them from being committed to GitHub.

---

## 5. Zero Data Collection Guarantee

Every generated hook, caption, and description is logged **only on your own device** at `local-data/ai-history/history.jsonl` (strictly `.gitignore`-protected). ClipForge Studio never sends your prompts, chats, cookies, or keys to any developer server.
