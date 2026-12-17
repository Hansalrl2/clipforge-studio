/**
 * ============================================================================
 *  CLIPFORGE STUDIO v8.1.0 — 100% FREE & OPEN-SOURCE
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
  "src/attribution.js": "31e0739e44dbe4e491e237bd74d9209d5241e48b2f19c2c149df1a9df90d70cb",
  "src/utils.js": "8ab5f4086e8889fc846178697eabff1bdfbbf1d3bbe699d220918f8db30c3ca7",
  "src/deviceEngine.js": "3df190a9e2034c12c797500b758a8c610e9076cebcd604a2a62e78ac48e85598",
  "src/plugins.js": "ab42f005e05b672f6e296c211f75e0c98caafa09385e11347d3de8dd09e990b4",
  "src/errorReporter.js": "bc5cb44b8aa1d122e19761150b656011692a2e1aead2dcf539effed18a56956d",
  "src/downloader.js": "5a8c80868a8865686df09c8cf78a71fe7dcb625aa21eb7465e3c0df543cf111f",
  "src/clipper.js": "37c8c11241749cf8007ec2d9e9ed98008e86f6b2e40785edbe1536eff3b478b4",
  "src/aiGenerator.js": "a9b9ec9d0cd77bfbf15ef9a10b57947d1392a80dc5ea81f005faa26dca7bc73e",
  "src/musicGenerator.js": "f024e648c4089eebb30f9d52e475c91a0951b3998c4eacac6a68bc8779125d11",
  "src/zipper.js": "a62af6cbdbddc3264fd8a04d56489597a305397cec5e3a906d5ef2630bcaf5fa",
  "index.js": "d3306b5ba9010da96bb315f2bcbebdcca770f7043d88e06d894e3cb7f3f75a87",
  "server.js": "026c2e15678120d2618973dbc6bf4adc62aced37b7e59f9e4bfe4088c0d730aa"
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
