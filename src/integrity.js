/**
 * ============================================================================
 *  CLIPFORGE STUDIO v6.2.0 — 100% FREE & OPEN-SOURCE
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
  "src/attribution.js": "d3808c238b8a4a2f5d96a00c2035aa157ff58edf3ec236c425ecc6cd35ebcb9e",
  "src/utils.js": "43889a360a768ff8915f00076341c22b184f120a1e404e058b49a98f5e2c534d",
  "src/deviceEngine.js": "e70e4b6b19fb0ddb5f55a9169f929618e72de00246fcf170f9dc8c2a078178d8",
  "src/plugins.js": "3b9f17d54de9e53480e3f79388be7cf2175d4e692064c606c9bc739edee3806a",
  "src/errorReporter.js": "eab4d23a6f8f9bd3b7bb9d47897921110f03f3322a99627be17821b2498ad1c0",
  "src/downloader.js": "dbdb47f84b90a5cdad15a9551cc4be3f328e8c6b874ab83ae95c711143c1bf5c",
  "src/clipper.js": "b878bf0c0bbbd15d982e7df5f5186dff4eb4c3f81d12148419d491ab501d14a2",
  "src/aiGenerator.js": "d5da14c16c2e41c8a66108e135b4497280b48687b87616702cdb08e820d12483",
  "src/zipper.js": "db960d5df2f19c5cb63073780b811dbd6c289d1945631d0185553a5fef52e3db",
  "index.js": "f071d69802d6210609f0f7d1d125a9089fc89e979fff23f8db4162996730a03f",
  "server.js": "e4498d6528ce469ce3d488005e77413ec38e66e4343486c055c2238b0bcdfcc4"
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
