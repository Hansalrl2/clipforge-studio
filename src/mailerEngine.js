/**
 * ============================================================================
 *  CLIPFORGE STUDIO v16.1.0 — On-Device Serverless Auto-Mailer (PRIVATE / CLOSED-SOURCE)
 *  Sender  : hansalrldigitalcloud.id@gmail.com
 *  Mode    : 100% On-Device Serverless (Termux/PC sends directly via Gmail SMTP
 *            + Offline Outbox Queue + node-cron Auto-Retry + mailto: Fallback)
 *  License : PRIVATE — NEVER PUBLISH TO GITHUB
 * ============================================================================
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import nodemailer from 'nodemailer';
import cron from 'node-cron';

const DEFAULT_SENDER = 'hansalrldigitalcloud.id@gmail.com';
const DATA_DIR = path.join(os.homedir(), '.clipforge-studio-data');
const ENV_PATH = path.join(DATA_DIR, 'api-keys.env');
const OUTBOX_PATH = path.join(DATA_DIR, 'email-outbox.json');
const RECEIPTS_DIR = path.join(DATA_DIR, 'email-receipts');

let cronTask = null;
let workerRunning = false;

function ensureMailerDirs() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(RECEIPTS_DIR, { recursive: true });
}

function readOutbox() {
  ensureMailerDirs();
  if (!fs.existsSync(OUTBOX_PATH)) return [];
  try {
    const parsed = JSON.parse(fs.readFileSync(OUTBOX_PATH, 'utf-8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeOutbox(items) {
  ensureMailerDirs();
  fs.writeFileSync(OUTBOX_PATH, JSON.stringify(items.slice(0, 150), null, 2), 'utf-8');
}

function buildMailtoUrl(to, subject, plainText) {
  return `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(plainText)}`;
}

export function isMailerConfigured() {
  const user = (process.env.SMTP_USER || DEFAULT_SENDER).trim();
  const pass = (process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
  return Boolean(user && pass && pass.length >= 12);
}

export function saveDeviceSmtpConfig({ smtpUser = DEFAULT_SENDER, smtpPass = '' } = {}) {
  ensureMailerDirs();
  const cleanUser = String(smtpUser || DEFAULT_SENDER).trim() || DEFAULT_SENDER;
  const cleanPass = String(smtpPass || '').replace(/\s+/g, '');
  if (!cleanPass || cleanPass.length < 12) {
    return { ok: false, error: 'Masukkan 16 digit Gmail App Password (tanpa spasi) agar perangkat bisa mengirim email otomatis.' };
  }

  let lines = [];
  if (fs.existsSync(ENV_PATH)) {
    lines = fs.readFileSync(ENV_PATH, 'utf-8').split(/\r?\n/).filter((l) => {
      const t = l.trim();
      return t && !t.startsWith('SMTP_USER=') && !t.startsWith('SMTP_PASS=') && !t.startsWith('GMAIL_APP_PASSWORD=');
    });
  }
  lines.push(`SMTP_USER=${cleanUser}`);
  lines.push(`SMTP_PASS=${cleanPass}`);
  fs.writeFileSync(ENV_PATH, lines.join('\n') + '\n', { mode: 0o600 });

  process.env.SMTP_USER = cleanUser;
  process.env.SMTP_PASS = cleanPass;

  return {
    ok: true,
    configured: true,
    sender: cleanUser,
    savedAt: ENV_PATH,
    message: `Email otomatis perangkat aktif untuk ${cleanUser} (100% serverless, tersimpan lokal & tidak pernah di-push ke GitHub).`
  };
}

function createTransporter() {
  const user = (process.env.SMTP_USER || DEFAULT_SENDER).trim();
  const pass = (process.env.SMTP_PASS || process.env.GMAIL_APP_PASSWORD || '').replace(/\s+/g, '');
  if (!pass || pass.length < 12) return null;
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: Number(process.env.SMTP_PORT || 465),
    secure: String(process.env.SMTP_SECURE || 'true') !== 'false',
    connectionTimeout: 10000,
    greetingTimeout: 10000,
    auth: { user, pass }
  });
}

async function dispatchOrQueueEmail({ type, to, subject, html, plainText, orderId = '' }) {
  ensureMailerDirs();
  const fromEmail = (process.env.SMTP_USER || DEFAULT_SENDER).trim();
  const id = `MAIL-${crypto.randomBytes(4).toString('hex').toUpperCase()}`;
  const mailtoUrl = buildMailtoUrl(to, subject, plainText);
  const receiptFile = path.join(RECEIPTS_DIR, `${id}.html`);
  fs.writeFileSync(receiptFile, html, 'utf-8');

  const record = {
    id,
    type,
    orderId,
    from: fromEmail,
    to,
    subject,
    html,
    plainText,
    mailtoUrl,
    receiptFile,
    status: 'queued',
    attempts: 0,
    lastError: null,
    createdAt: new Date().toISOString(),
    sentAt: null
  };

  const transporter = createTransporter();
  if (transporter) {
    record.attempts += 1;
    try {
      await transporter.sendMail({
        from: `"ClipForge Studio" <${fromEmail}>`,
        to,
        bcc: to.toLowerCase() === fromEmail.toLowerCase() ? undefined : fromEmail,
        subject,
        text: plainText,
        html
      });
      record.status = 'sent';
      record.sentAt = new Date().toISOString();
      record.lastError = null;
    } catch (err) {
      record.status = 'queued';
      record.lastError = err.message;
    }
  } else {
    record.status = 'queued';
    record.lastError = 'Menunggu aktivasi Gmail App Password di perangkat (atau kirim manual 1-klik lewat tombol Buka Aplikasi Email).';
  }

  const outbox = readOutbox();
  outbox.unshift(record);
  writeOutbox(outbox);

  return {
    sent: record.status === 'sent',
    queuedOnDevice: record.status === 'queued',
    mailId: id,
    from: fromEmail,
    to,
    mailtoUrl,
    receiptFile,
    reason: record.lastError || undefined
  };
}

export async function flushOutboxQueue() {
  const outbox = readOutbox();
  const queued = outbox.filter((item) => item.status === 'queued' && item.attempts < 10);
  if (!queued.length) {
    return { ok: true, processed: 0, sentCount: 0, remaining: 0 };
  }
  const transporter = createTransporter();
  if (!transporter) {
    return {
      ok: false,
      processed: 0,
      sentCount: 0,
      remaining: queued.length,
      error: 'Gmail App Password belum diatur di perangkat. Isi dulu di panel Email Otomatis Perangkat.'
    };
  }

  let sentCount = 0;
  const fromEmail = (process.env.SMTP_USER || DEFAULT_SENDER).trim();
  for (const item of queued) {
    item.attempts = (item.attempts || 0) + 1;
    try {
      await transporter.sendMail({
        from: `"ClipForge Studio" <${fromEmail}>`,
        to: item.to,
        bcc: item.to.toLowerCase() === fromEmail.toLowerCase() ? undefined : fromEmail,
        subject: item.subject,
        text: item.plainText || '',
        html: item.html
      });
      item.status = 'sent';
      item.sentAt = new Date().toISOString();
      item.lastError = null;
      sentCount += 1;
    } catch (err) {
      item.lastError = err.message;
    }
  }

  writeOutbox(outbox);
  const remaining = outbox.filter((item) => item.status === 'queued').length;
  return { ok: true, processed: queued.length, sentCount, remaining };
}

export function startOnDeviceMailerWorker() {
  if (workerRunning) return { running: true };
  workerRunning = true;
  cronTask = cron.schedule('* * * * *', async () => {
    try {
      if (isMailerConfigured()) {
        await flushOutboxQueue();
      }
    } catch {}
  });
  return { running: true, interval: 'Every 1 minute (on-device serverless)' };
}

export function getDeviceMailerStatus() {
  const outbox = readOutbox();
  const sentCount = outbox.filter((x) => x.status === 'sent').length;
  const queuedCount = outbox.filter((x) => x.status === 'queued').length;
  return {
    ok: true,
    mode: '100% On-Device Serverless Mailer (Zero Cloud Server)',
    configured: isMailerConfigured(),
    sender: (process.env.SMTP_USER || DEFAULT_SENDER).trim(),
    workerRunning,
    envPath: ENV_PATH,
    stats: { total: outbox.length, sent: sentCount, queued: queuedCount },
    recent: outbox.slice(0, 15).map(({ html, ...rest }) => rest)
  };
}

export async function sendTestEmail(toEmail = '') {
  const target = String(toEmail || process.env.SMTP_USER || DEFAULT_SENDER).trim();
  const plainText = `Halo Hans!\n\nIni email tes otomatis 100% serverless dari perangkat lokal ClipForge Studio v16.1.0.\nWaktu: ${new Date().toISOString()}\nStatus: AKTIF & BERJALAN DI PERANGKAT SENDIRI.`;
  const html = `
  <div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;background:#0a0c10;color:#f4f4f5;padding:22px;border-radius:12px;border:1px solid #10b981;">
    <h2 style="margin:0 0 8px;color:#10b981;">ClipForge Studio — Test Auto-Email Perangkat OK!</h2>
    <p style="font-size:13px;color:#d4d4d8;line-height:1.6;">Email ini dikirim <strong>langsung dari perangkat kamu sendiri</strong> (100% serverless, tanpa server cloud).</p>
    <p style="font-size:12px;color:#a1a1aa;">Timestamp: ${new Date().toISOString()}</p>
  </div>`;
  return dispatchOrQueueEmail({
    type: 'test',
    to: target,
    subject: '[ClipForge Studio] Test Auto-Email Perangkat Serverless Berhasil',
    html,
    plainText
  });
}

export async function sendOrderInvoiceEmail({ buyerEmail, orderId, exactAmountFormatted, uniqueCode, durationDays }) {
  const fromEmail = (process.env.SMTP_USER || DEFAULT_SENDER).trim();
  const plainText = `ClipForge Studio — Tagihan Pembayaran Otomatis\nID Transaksi: ${orderId}\nNominal Transfer Tepat (QRIS CV HANSALRL DIGITAL CLOUD): ${exactAmountFormatted}\nKode Verifikasi: ${uniqueCode}\nDurasi: Developer Mode Pro (${durationDays} Hari)\n\nSetelah transfer, balas email ini dengan bukti transfer agar Token Lisensi terbaru langsung dikirim otomatis.`;
  const html = `
  <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;background:#0a0c10;color:#f4f4f5;padding:24px;border-radius:14px;border:1px solid #232836;">
    <h2 style="margin:0 0 8px;color:#fbbf24;">ClipForge Studio — Tagihan Pembayaran Otomatis</h2>
    <p style="font-size:13px;color:#d4d4d8;line-height:1.6;">Halo, terima kasih telah memesan akses <strong>Developer Mode Pro (${durationDays} Hari)</strong>.</p>
    <div style="background:#11141c;border:1px solid #f97316;border-radius:10px;padding:14px;margin:14px 0;">
      <div style="font-size:12px;color:#a1a1aa;">ID Transaksi</div>
      <div style="font-size:16px;font-weight:800;color:#fff;font-family:monospace;">${orderId}</div>
      <div style="font-size:12px;color:#a1a1aa;margin-top:10px;">Nominal Transfer Tepat (QRIS CV HANSALRL DIGITAL CLOUD)</div>
      <div style="font-size:22px;font-weight:900;color:#fbbf24;">${exactAmountFormatted}</div>
      <div style="font-size:12px;color:#6ee7b7;margin-top:6px;">Kode Verifikasi Pembayaran: <strong>${uniqueCode}</strong></div>
    </div>
    <p style="font-size:12.5px;color:#a1a1aa;line-height:1.5;">
      Setelah transfer tepat sesuai nominal di atas, balas email ini dengan bukti transfer atau klik tombol cek pembayaran di aplikasi. Sistem akan memverifikasi dan mengirimkan <strong>Token Lisensi terbaru</strong> langsung ke email ini.
    </p>
    <p style="font-size:11px;color:#71717a;margin-top:18px;">Dikirim otomatis dari perangkat ClipForge Studio — ${fromEmail}</p>
  </div>`;

  return dispatchOrQueueEmail({
    type: 'invoice',
    orderId,
    to: buyerEmail,
    subject: `[ClipForge Studio] Tagihan Pembayaran ${exactAmountFormatted} — ${orderId}`,
    html,
    plainText
  });
}

export async function sendLicenseTokenEmail({ buyerEmail, orderId, token, expiresAt, durationDays }) {
  const fromEmail = (process.env.SMTP_USER || DEFAULT_SENDER).trim();
  const plainText = `Pembayaran Terverifikasi — Token Lisensi Aktif!\nID Transaksi: ${orderId}\nToken Lisensi Rahasia: ${token}\nDurasi: ${durationDays} Hari (Aktif hingga ${expiresAt})\n\nMasukkan email dan token di tab Dev Pro ClipForge Studio.`;
  const html = `
  <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;background:#0a0c10;color:#f4f4f5;padding:24px;border-radius:14px;border:1px solid #10b981;">
    <h2 style="margin:0 0 8px;color:#10b981;">Pembayaran Terverifikasi — Token Lisensi Aktif!</h2>
    <p style="font-size:13px;color:#d4d4d8;line-height:1.6;">Pembayaran untuk transaksi <strong>${orderId}</strong> telah terverifikasi. Berikut token lisensi Developer Mode Pro (${durationDays} Hari) kamu:</p>
    <div style="background:#11141c;border:1px solid #10b981;border-radius:10px;padding:16px;margin:14px 0;text-align:center;">
      <div style="font-size:11px;color:#a1a1aa;margin-bottom:6px;">TOKEN LISENSI RAHASIA (JANGAN DIBAGIKAN)</div>
      <div style="font-size:18px;font-weight:900;color:#6ee7b7;font-family:monospace;letter-spacing:1px;word-break:break-all;">${token}</div>
      <div style="font-size:11.5px;color:#a1a1aa;margin-top:8px;">Aktif hingga: ${expiresAt}</div>
    </div>
    <p style="font-size:12.5px;color:#d4d4d8;">Masukkan email kamu dan token di atas pada tab <strong>Dev Pro</strong> di ClipForge Studio untuk langsung membuka seluruh fitur Developer Mode.</p>
    <p style="font-size:11px;color:#71717a;margin-top:18px;">ClipForge Studio On-Device Serverless Billing — ${fromEmail}</p>
  </div>`;

  return dispatchOrQueueEmail({
    type: 'license',
    orderId,
    to: buyerEmail,
    subject: `[ClipForge Studio] Token Lisensi Developer Mode Aktif — ${orderId}`,
    html,
    plainText
  });
}
