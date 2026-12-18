#!/usr/bin/env node
/**
 * ClipForge Studio v15.0.0 — Hans Auto-License Issuer & Automated Email Sender (PRIVATE)
 * Usage: node scripts/issue-license.js <3-digit> <email-pembeli> [durasi-hari=90] [order-id]
 */
import fs from 'fs';
import os from 'os';
import path from 'path';
import dotenv from 'dotenv';
import { issueAndEmailLicense, DEV_PLAN } from '../src/licenseEngine.js';

for (const envPath of [
  path.join(os.homedir(), '.clipforge-studio-data', 'api-keys.env'),
  path.resolve('./config/api-keys.env')
]) {
  if (fs.existsSync(envPath)) dotenv.config({ path: envPath, override: false });
}

const [,, code3, buyerEmail, daysArg, orderIdArg] = process.argv;
if (!code3 || !buyerEmail) {
  console.log('\nClipForge Studio v15 — Generator Token Anti-Tebak & Pengirim Email Otomatis');
  console.log('Cara pakai:');
  console.log('  node scripts/issue-license.js <3-digit> <email-pembeli> [hari=90] [order-id]\n');
  process.exit(1);
}

const days = Number(daysArg) || DEV_PLAN.durationDays;
const res = await issueAndEmailLicense({
  uniqueCode: code3,
  buyerEmail,
  orderId: orderIdArg || 'HANS-VERIFIED',
  durationDays: days
});

console.log('\n====================================================================');
console.log('  CLIPFORGE DEVELOPER MODE v15 — TOKEN LISENSI ANTI-TEBAK (CFK)');
console.log('====================================================================');
console.log(`  Email Pembeli   : ${res.issued.buyerEmail}`);
console.log(`  3 Digit Bayar   : ${res.issued.uniqueCode}`);
console.log(`  Masa Aktif      : ${res.issued.durationDays} hari (s/d ${res.issued.expiresAt})`);
console.log(`  TOKEN LISENSI   : ${res.issued.token}`);
console.log(`  Email Otomatis  : ${res.emailDispatched ? 'TERKIRIM via hansalrldigitalcloud.id@gmail.com' : 'BELUM TERKIRIM (' + res.emailError + ')'}`);
console.log('====================================================================\n');
