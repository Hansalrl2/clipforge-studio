/**
 * ============================================================================
 *  CLIPFORGE STUDIO v7.0.0 — 100% FREE & OPEN-SOURCE
 *  Author  : Hansalrl2
 *  Repo    : https://github.com/Hansalrl2/clipforge-studio
 *  Socials : YT/TikTok @xihanzalidclip | SnackVideo @xihanzalid | IG @yoyocnkg
 *  License : AGPL-3.0-only | Copyright (C) 2026 Hansalrl2
 * ============================================================================
 */
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { verifyAttribution } from './attribution.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT_DIR = path.resolve(__dirname, '..');

const PROTECTED_MANIFEST = Object.freeze({
  "LICENSE": "8486a10c4393cee1c25392769ddd3b2d6c242d6ec7928e1414efff7dfb2f07ef",
  "src/attribution.js": "3b36ebaae0b7719438f51ef6628ad0df04cf28316b4b0dd54690b9a74e1a285a",
  "src/utils.js": "2016cfe8fb3ecf4a7af23ad7037bda652012028a600182374c9b16c3fae967c6",
  "src/deviceEngine.js": "0406bc671799acde24ada59ac3e89b81c8240080abdc28331f4275abd4d5199b",
  "src/plugins.js": "7585129276fc829f212c05b4d7e4bf249ea0b60dd5aa4cdf22efcc4091cde7cf",
  "src/errorReporter.js": "1d18565c9e96d8c3cfa2123ef3bfe20d066f302ca656e1c9b85a59c8abda78d8",
  "src/downloader.js": "f20e7ff1a8e577277a047a00fe9120d5d686f26e2ba7ce90edbd6b297715eea9",
  "src/clipper.js": "d32d507e34797706083b4449bfb78e81995e6b48c5fc04db5f8eccd3379f968b",
  "src/aiGenerator.js": "375a1eefc65d90be1a017aeb8752d0da901e830db7401edfd98de1c85727b42b",
  "src/zipper.js": "1f224abe0a36fc751e1190d9b89621f174b5a417f4132b73229c42a37e69b12c",
  "index.js": "116d55a994eab7a80a4eb8a30974988300770b3e5482fa95de55211a2fa19cd4",
  "server.js": "176173f4e5bf03afe6410fb807963afa128f33c9cefcf6b847eabfc001d0a910"
});

export function verifyIntegrity() {
  verifyAttribution();

  for (const [relPath, expectedHash] of Object.entries(PROTECTED_MANIFEST)) {
    const fullPath = path.join(ROOT_DIR, relPath);
    if (!fs.existsSync(fullPath)) {
      console.error(`\n[ANTI-RECODE ERROR] Protected file missing: ${relPath}`);
      console.error('Restore original GNU AGPLv3 release from: https://github.com/Hansalrl2/clipforge-studio\n');
      process.exit(1);
    }
    const actualHash = crypto.createHash('sha256').update(fs.readFileSync(fullPath)).digest('hex');
    if (actualHash !== expectedHash) {
      console.error(`\n[ANTI-RECODE ERROR] Integrity check failed on: ${relPath}`);
      console.error('File inti atau LICENSE GNU AGPLv3 dimodifikasi. Eksekusi dihentikan.');
      console.error('Official source: https://github.com/Hansalrl2/clipforge-studio\n');
      process.exit(1);
    }
  }
  return true;
}
