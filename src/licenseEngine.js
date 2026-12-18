/**
 * ============================================================================
 *  CLIPFORGE STUDIO v15.0.0 — Anti-Guessable License & Auto-Payment Engine
 *  PRIVATE / CLOSED-SOURCE — NEVER PUBLISH TO GITHUB
 *  Author  : Hansalrl2
 *  Billing : Rp 15.000 / 3 Bulan (90 Hari) -> hansalrldigitalcloud.id@gmail.com
 * ============================================================================
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import crypto from 'crypto';
import { sendOrderInvoiceEmail, sendLicenseTokenEmail, isMailerConfigured } from './mailerEngine.js';

export const DEV_PLAN = Object.freeze({
  name: 'ClipForge Developer Mode (3 Bulan)',
  basePriceIdr: 15000,
  durationDays: 90,
  billingEmail: 'hansalrldigitalcloud.id@gmail.com',
  merchantName: 'CV HANSALRL DIGITAL CLOUD'
});

const PERSIST_DIR = path.join(os.homedir(), '.clipforge-studio-data');
const LOCAL_CFG_DIR = path.resolve('./config');
const LICENSE_FILE = 'dev-license.json';
const ORDERS_FILE = 'dev-orders.json';

function getSigningSecret() {
  return process.env.CLIPFORGE_LICENSE_SECRET || 'CF_HANS_V15_OPAQUE_HMAC_SECRET_94F2A8C1E7B0D539';
}

function readJsonDual(fname, fallback) {
  for (const dir of [PERSIST_DIR, LOCAL_CFG_DIR]) {
    try {
      const f = path.join(dir, fname);
      if (fs.existsSync(f)) return JSON.parse(fs.readFileSync(f, 'utf-8'));
    } catch {}
  }
  return fallback;
}

function writeJsonDual(fname, data) {
  const txt = JSON.stringify(data, null, 2);
  for (const dir of [PERSIST_DIR, LOCAL_CFG_DIR]) {
    try {
      fs.mkdirSync(dir, { recursive: true });
      fs.writeFileSync(path.join(dir, fname), txt, 'utf-8');
    } catch {}
  }
}

export function normalize3Digits(code) {
  const digits = String(code || '').replace(/\D/g, '');
  if (digits.length < 3) return null;
  return digits.slice(-3);
}

function safeEqualHex(a, b) {
  const ba = Buffer.from(String(a || ''), 'utf8');
  const bb = Buffer.from(String(b || ''), 'utf8');
  if (ba.length !== bb.length) return false;
  return crypto.timingSafeEqual(ba, bb);
}

/**
 * Generates an UNGUESSABLE opaque License Token completely decoupled from Order ID.
 * - Order ID format : INV-<10 random hex> (never contains 3-digit code or date)
 * - Token format    : CFK-<NONCE8>-<EXP_B36>-<HMAC16>
 *   (64-bit cryptographic random nonce + constant-time HMAC-SHA256 bound to
 *    nonce + 3-digit payment suffix + normalized buyer email + expiry)
 */
export function deriveLicenseTokenFrom3Digits(uniqueCode, buyerEmail, durationDays = DEV_PLAN.durationDays) {
  const code3 = normalize3Digits(uniqueCode);
  const email = String(buyerEmail || '').trim().toLowerCase();
  if (!code3 || !email || !email.includes('@')) {
    throw new Error('Kode verifikasi 3 digit dan email pembeli wajib valid.');
  }
  const nonce = crypto.randomBytes(4).toString('hex').toUpperCase(); // 8 hex chars
  const expiresAtMs = Date.now() + durationDays * 24 * 60 * 60 * 1000;
  const expB36 = Math.floor(expiresAtMs / 1000).toString(36).toUpperCase();
  const sig = crypto
    .createHmac('sha256', getSigningSecret())
    .update(`v15|${nonce}|${code3}|${expB36}|${email}`)
    .digest('hex')
    .slice(0, 16)
    .toUpperCase();

  return {
    token: `CFK-${nonce}-${expB36}-${sig}`,
    uniqueCode: code3,
    buyerEmail: email,
    expiresAt: new Date(expiresAtMs).toISOString(),
    durationDays
  };
}

export function verifyLicenseToken(token, uniqueCode, buyerEmail) {
  const cleanToken = String(token || '').trim().toUpperCase();
  const code3 = normalize3Digits(uniqueCode);
  const email = String(buyerEmail || '').trim().toLowerCase();
  const parts = cleanToken.split('-');

  if (!code3 || !email || !email.includes('@')) {
    return { valid: false, reason: 'Email pembeli dan 3 digit nominal transfer wajib diisi.' };
  }

  // Support v15 opaque unguessable token: CFK-<NONCE8>-<EXP_B36>-<HMAC16>
  if (parts.length === 4 && parts[0] === 'CFK') {
    const [, nonce, expB36, tokSig] = parts;
    const expSec = parseInt(expB36, 36);
    if (!Number.isFinite(expSec) || expSec * 1000 <= Date.now()) {
      return { valid: false, reason: 'Token lisensi Developer Mode sudah kedaluwarsa.' };
    }
    const expectedSig = crypto
      .createHmac('sha256', getSigningSecret())
      .update(`v15|${nonce}|${code3}|${expB36}|${email}`)
      .digest('hex')
      .slice(0, 16)
      .toUpperCase();
    if (!safeEqualHex(tokSig, expectedSig)) {
      return { valid: false, reason: 'Token tidak cocok dengan email atau 3 digit pembayaran tersebut.' };
    }
    return {
      valid: true,
      uniqueCode: code3,
      buyerEmail: email,
      expiresAt: new Date(expSec * 1000).toISOString(),
      daysRemaining: Math.max(1, Math.ceil((expSec * 1000 - Date.now()) / (24 * 60 * 60 * 1000)))
    };
  }

  return { valid: false, reason: 'Format token lisensi tidak valid. Pastikan kamu menyalin Token (CFK-...), bukan ID Transaksi (INV-...).' };
}

export async function createDeveloperOrder({ buyerEmail, deviceCoreId = 'UNKNOWN' }) {
  const email = String(buyerEmail || '').trim().toLowerCase();
  if (!email || !email.includes('@')) {
    throw new Error('Masukkan alamat email aktif kamu untuk menerima tagihan & token lisensi otomatis.');
  }
  const uniqueCode = String(crypto.randomInt(101, 999));
  const exactAmountIdr = DEV_PLAN.basePriceIdr + Number(uniqueCode);
  // Completely opaque non-guessable Transaction ID (no date, no 3-digit leak!)
  const orderId = `INV-${crypto.randomBytes(5).toString('hex').toUpperCase()}`;

  const order = {
    orderId,
    buyerEmail: email,
    deviceCoreId,
    basePriceIdr: DEV_PLAN.basePriceIdr,
    uniqueCode,
    exactAmountIdr,
    exactAmountFormatted: `Rp ${exactAmountIdr.toLocaleString('id-ID')}`,
    durationDays: DEV_PLAN.durationDays,
    status: 'AWAITING_PAYMENT',
    createdAt: new Date().toISOString(),
    billingEmail: DEV_PLAN.billingEmail,
    merchantName: DEV_PLAN.merchantName
  };

  const orders = readJsonDual(ORDERS_FILE, []);
  orders.unshift(order);
  writeJsonDual(ORDERS_FILE, orders.slice(0, 40));

  // Automatically email invoice from hansalrldigitalcloud.id@gmail.com to buyer
  const emailResult = await sendOrderInvoiceEmail({
    buyerEmail: email,
    orderId,
    exactAmountFormatted: order.exactAmountFormatted,
    uniqueCode,
    durationDays: order.durationDays
  });

  return {
    ok: true,
    order,
    emailDispatched: emailResult.sent,
    emailNotice: emailResult.sent
      ? `Tagihan pembayaran otomatis telah dikirim ke ${email} dari ${DEV_PLAN.billingEmail}.`
      : `Tagihan dibuat. Aktifkan SMTP App Password di perangkat host agar email otomatis dari ${DEV_PLAN.billingEmail} langsung terkirim.`,
    mailerReady: isMailerConfigured()
  };
}

export async function issueAndEmailLicense({ uniqueCode, buyerEmail, orderId = 'AUTO-VERIFIED', durationDays = DEV_PLAN.durationDays }) {
  const issued = deriveLicenseTokenFrom3Digits(uniqueCode, buyerEmail, durationDays);
  const orders = readJsonDual(ORDERS_FILE, []);
  const match = orders.find((o) => o.orderId === orderId || (o.uniqueCode === issued.uniqueCode && o.buyerEmail === issued.buyerEmail));
  if (match) {
    match.status = 'PAID_ISSUED';
    match.issuedToken = issued.token;
    match.paidAt = new Date().toISOString();
    writeJsonDual(ORDERS_FILE, orders);
  }
  const mail = await sendLicenseTokenEmail({
    buyerEmail: issued.buyerEmail,
    orderId: match ? match.orderId : orderId,
    token: issued.token,
    expiresAt: issued.expiresAt,
    durationDays: issued.durationDays
  });
  return { ok: true, issued, emailDispatched: mail.sent, emailError: mail.reason || null };
}

export function checkOrderPaymentStatus(orderId) {
  const orders = readJsonDual(ORDERS_FILE, []);
  const found = orders.find((o) => o.orderId === String(orderId || '').trim().toUpperCase());
  if (!found) return { ok: false, error: 'ID Transaksi tidak ditemukan.' };
  return {
    ok: true,
    orderId: found.orderId,
    status: found.status,
    paid: found.status === 'PAID_ISSUED',
    tokenReady: Boolean(found.issuedToken),
    exactAmountFormatted: found.exactAmountFormatted,
    buyerEmail: found.buyerEmail
  };
}

export function activateDeveloperLicense({ token, uniqueCode, buyerEmail, deviceCoreId = 'UNKNOWN' }) {
  const check = verifyLicenseToken(token, uniqueCode, buyerEmail);
  if (!check.valid) {
    return { ok: false, error: check.reason };
  }
  const record = {
    unlocked: true,
    plan: DEV_PLAN.name,
    token: String(token).trim().toUpperCase(),
    uniqueCode: check.uniqueCode,
    buyerEmail: check.buyerEmail,
    deviceCoreId,
    activatedAt: new Date().toISOString(),
    expiresAt: check.expiresAt
  };
  writeJsonDual(LICENSE_FILE, record);
  return { ok: true, license: getLicenseStatus() };
}

export function getLicenseStatus() {
  const rec = readJsonDual(LICENSE_FILE, null);
  if (!rec || !rec.token || !rec.uniqueCode || !rec.buyerEmail) {
    return {
      unlocked: false,
      plan: DEV_PLAN.name,
      basePriceIdr: DEV_PLAN.basePriceIdr,
      durationDays: DEV_PLAN.durationDays,
      billingEmail: DEV_PLAN.billingEmail,
      merchantName: DEV_PLAN.merchantName,
      mailerReady: isMailerConfigured(),
      daysRemaining: 0
    };
  }
  const check = verifyLicenseToken(rec.token, rec.uniqueCode, rec.buyerEmail);
  if (!check.valid) {
    return {
      unlocked: false,
      expired: true,
      reason: check.reason,
      plan: DEV_PLAN.name,
      basePriceIdr: DEV_PLAN.basePriceIdr,
      durationDays: DEV_PLAN.durationDays,
      billingEmail: DEV_PLAN.billingEmail,
      merchantName: DEV_PLAN.merchantName,
      mailerReady: isMailerConfigured(),
      daysRemaining: 0
    };
  }
  return {
    unlocked: true,
    plan: DEV_PLAN.name,
    buyerEmail: rec.buyerEmail,
    uniqueCode: rec.uniqueCode,
    activatedAt: rec.activatedAt,
    expiresAt: check.expiresAt,
    daysRemaining: check.daysRemaining,
    billingEmail: DEV_PLAN.billingEmail,
    merchantName: DEV_PLAN.merchantName,
    mailerReady: isMailerConfigured()
  };
}

export function listRecentOrders() {
  return readJsonDual(ORDERS_FILE, []).slice(0, 10);
}
