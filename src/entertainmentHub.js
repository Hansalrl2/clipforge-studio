/**
 * ============================================================================
 *  CLIPFORGE STUDIO v17.0.0 — Interactive AI Chat, Novel & Unlimited Dracin Hub
 *  Author  : Hansalrl2
 *  Repo    : https://github.com/Hansalrl2/clipforge-studio
 *  License : AGPL-3.0-only | Copyright (C) 2026 Hansalrl2
 * ============================================================================
 */
import yts from 'yt-search';

export const MINI_NOVELS = [
  {
    id: 'kaisar-rahasia-ep1',
    title: 'Pewaris Takhta di Balik Warung Kopi',
    genre: 'Dracin Modern / CEO Rahasia',
    chapters: [
      {
        ch: 1,
        heading: 'Bab 1 — Pemuda Berjaket Lusuh',
        body: 'Hujan tipis membasahi kaca kafe kecil di sudut kota. Arka menyeduh kopi tubruk dengan tenang saat tiga mobil mewah berhenti mendadak di depan pintu. Seorang pria berjas hitam berlari masuk lalu berlutut di hadapan meja kasir: "Tuan Muda, seluruh dewan direksi menunggu tanda tangan Anda malam ini." Para pelanggan terdiam, sementara Arka hanya tersenyum tipis sambil menyerahkan gelas kopi terakhirnya.'
      },
      {
        ch: 2,
        heading: 'Bab 2 — Kontrak Satu Triliun',
        body: 'Di ruang rapat lantai 88, semua orang meremehkan Arka yang masih memakai sepatu kanvas. Namun ketika layar proyektor menampilkan kode otorisasi utama yang hanya diketahui pendiri perusahaan, seluruh ruangan mendadak sunyi. "Aku tidak datang untuk membalas dendam," ucap Arka tenang. "Aku datang untuk mengambil kembali apa yang seharusnya menjadi milik rakyat kecil."'
      }
    ]
  },
  {
    id: 'pendekar-langit-ep1',
    title: 'Pedang Awan Sembilan Penjuru',
    genre: 'Dracin Wuxia / Pendekar',
    chapters: [
      {
        ch: 1,
        heading: 'Bab 1 — Gulungan Giok Terlarang',
        body: 'Di puncak Gunung Kabut, Lin Feng membuka gulungan giok kuno yang ditinggalkan gurunya. Cahaya keemasan melesat menembus awan malam, membangunkan roh pedang yang telah tertidur selama tiga ratus tahun. "Jika dunia persilatan lupa pada keadilan, biar pedang ini yang mengingatkan mereka."'
      },
      {
        ch: 2,
        heading: 'Bab 2 — Duel di Jembatan Naga',
        body: 'Tujuh tetua sekte bayangan mengepung Jembatan Naga. Lin Feng hanya mengangkat ranting bambu, namun satu ayunannya membelah kabut menjadi dua. "Kalian membawa tujuh pedang pusaka, aku hanya membawa satu niat lurus." Dalam sekejap, angin gunung berhenti berembus.'
      }
    ]
  },
  {
    id: 'romansa-kota-ep1',
    title: 'Janji di Stasiun Kereta Terakhir',
    genre: 'Romansa / Slice of Life',
    chapters: [
      {
        ch: 1,
        heading: 'Bab 1 — Payung Biru Pukul 23.00',
        body: 'Kereta terakhir baru saja berangkat ketika Nara menyadari ponselnya kehabisan baterai. Tepat saat ia menghela napas, seseorang menyodorkan payung biru dari samping. "Kamu masih suka ketinggalan kereta ya?" suara yang tak pernah ia lupakan selama lima tahun terakhir itu akhirnya kembali terdengar.'
      }
    ]
  }
];

export const DRACIN_PRESETS = [
  { label: 'Dracin CEO Rahasia Sub Indo', query: 'drama china ceo rahasia sub indo full' },
  { label: 'Dracin Kaisar & Pendekar', query: 'drama china pendekar kaisar sub indo' },
  { label: 'Dracin Romantis Viral', query: 'drama china romantis viral sub indo' },
  { label: 'Dracin Balas Dendam', query: 'drama china balas dendam sub indo full episode' },
  { label: 'Short Dracin 1 Menit', query: 'dracin viral shorts sub indo' }
];

const OFFLINE_REPLIES = [
  {
    test: /(halo|hai|hi|hello|p\b|assalam)/i,
    reply: 'Halo bro! Aku AI Offline ClipForge Studio. Lagi santai atau lagi cari ide konten viral? Tanya apa aja — dari ide hook TikTok/Reels, coding, sampai tebak-tebakan biar gak gabut!'
  },
  {
    test: /(ide|konten|viral|fyp|hook|judul)/i,
    reply: 'Ide hook viral cepat: 1) Buka 2 detik pertama dengan konflik/hasil akhir dulu, 2) Tambah teks kontras besar di tengah atas, 3) Pakai potongan 30-45 detik dengan transisi cepat tiap 2.5 detik, 4) Akhiri dengan pertanyaan memancing komentar.'
  },
  {
    test: /(dracin|drama|novel)/i,
    reply: 'Tips klip Dracin FYP: potong pas momen "plot twist / identitas terbongkar", pastikan durasi minimal 30-60 detik, tambahkan kisi-kisi singkat di caption, lalu pakai tab Studio -> Dracin Hub buat cari sumber video gratis unlimited!'
  },
  {
    test: /(stiker|sticker|wa|whatsapp)/i,
    reply: 'Mau bikin Sticker Audio viral buat WA & WA Bisnis? Langsung pakai panel Sticker Audio WA di Tab Studio! Kamu bisa bikin stiker WebP 512x512 + audio PTT (.ogg) sekaligus export paket .wastickers yang bisa di-import ke WhatsApp seluruh dunia.'
  },
  {
    test: /(gabut|bosan|bosen|game|hiburan|joke|lucu)/i,
    reply: 'Lagi gabut? Coba main Mini Game Neon Catcher tepat di samping chat ini, atau baca Novel Dracin singkat di bawah! Fun fact: kenapa programmer suka mode gelap? Karena cahaya menarik bug!'
  },
  {
    test: /(siapa|author|pembuat|hans|clipforge)/i,
    reply: 'ClipForge Studio v17.0.0 dibuat oleh Hansalrl2 (@xihanzalidclip). 100% gratis, serverless on-device, tanpa cloud server — semua kerja langsung di perangkat kamu!'
  }
];

export async function replyInteractiveAiChat(message = '', history = []) {
  const cleanMsg = String(message || '').trim();
  if (!cleanMsg) {
    return { ok: false, error: 'Tulis pesan dulu biar AI bisa balas.' };
  }

  // Try Gemini AI if user configured GEMINI_API_KEY locally
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (apiKey && apiKey.length > 15) {
    try {
      const { GoogleGenAI } = await import('@google/genai');
      const ai = new GoogleGenAI({ apiKey });
      const ctx = Array.isArray(history)
        ? history.slice(-6).map((h) => `${h.role === 'user' ? 'User' : 'AI'}: ${h.text}`).join('\n')
        : '';
      const prompt = `Kamu adalah asisten AI interaktif yang ramah, santai, cerdas, dan seru di dalam aplikasi ClipForge Studio buatan Hansalrl2. Jawab singkat, hangat, dan membantu dalam bahasa Indonesia.\n${ctx ? ctx + '\n' : ''}User: ${cleanMsg}\nAI:`;
      const resp = await ai.models.generateContent({ model: 'gemini-2.5-flash', contents: prompt });
      const text = (resp.text || '').trim();
      if (text) {
        return { ok: true, mode: 'gemini-live', reply: text, timestamp: new Date().toISOString() };
      }
    } catch {
      // Fall back gracefully to 100% offline AI
    }
  }

  for (const rule of OFFLINE_REPLIES) {
    if (rule.test.test(cleanMsg)) {
      return { ok: true, mode: 'offline-on-device', reply: rule.reply, timestamp: new Date().toISOString() };
    }
  }

  const fallbackPool = [
    `Mantap pertanyaanmu tentang "${cleanMsg.slice(0, 60)}"! Mode AI Offline di perangkat siap bantu — kamu juga bisa isi GEMINI_API_KEY di tombol API Key untuk jawaban AI mendalam 24 jam.`,
    `Menarik nih: "${cleanMsg.slice(0, 60)}". Kalau mau dijadiin ide konten pendek, coba mulai dengan kalimat tanya 3 detik pertama biar penonton langsung berhenti scroll!`,
    `Siap bro! Aku catat "${cleanMsg.slice(0, 60)}". Sambil nunggu render video, kamu bisa coba Mini Game, baca Novel Dracin, atau bikin paket Sticker Audio WA di Tab Studio.`
  ];
  const pick = fallbackPool[cleanMsg.length % fallbackPool.length];
  return { ok: true, mode: 'offline-on-device', reply: pick, timestamp: new Date().toISOString() };
}

export async function searchUnlimitedDracin(query = 'drama china sub indo viral') {
  const q = String(query || '').trim() || 'drama china sub indo viral';
  try {
    const r = await yts(q);
    const videos = (r.videos || []).slice(0, 12).map((v) => ({
      title: v.title,
      url: v.url,
      duration: v.timestamp || '00:00',
      views: v.views || 0,
      author: v.author?.name || 'Open Source Feed',
      thumbnail: v.thumbnail || ''
    }));
    return { ok: true, query: q, source: 'Free Unlimited Open-Source Plugin (yt-search)', count: videos.length, videos };
  } catch (err) {
    return { ok: false, query: q, error: err.message, videos: [] };
  }
}
