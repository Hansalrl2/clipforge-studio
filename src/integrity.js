/**
 * ============================================================================
 *  CLIPFORGE STUDIO v6.3.0 — 100% FREE & OPEN-SOURCE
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
  "src/attribution.js": "f4ddce5dcdbac399629da100a0c7406f292ef74445e9e01ae1428d2d3e4097e1",
  "src/utils.js": "646f0a66446ba6096af84822586771e3858e20ffd60ed97cd9440921fbcf82bd",
  "src/deviceEngine.js": "f07299ffc8b02502aa10a861a207aa082285c2d3117e1cd4a8df7365f134833b",
  "src/plugins.js": "daa9646078643f4a6c9dddc00ffe69c74e799cb834fec67882710cd10386fa68",
  "src/errorReporter.js": "e7597c69518e5a1111389c3b3f008ae6733a49b63b71d9d6dd9b8ca68514fd8f",
  "src/downloader.js": "881afc1404dbc986338716b5e48ca2a617d3bed4ade7510b99a36ec0cc79f8f8",
  "src/clipper.js": "37edd0e420eab31f036c07b1d5c5a77212111ffb0320fac016f4b07978205666",
  "src/aiGenerator.js": "76214e96059a714a6a17b5700eab365b30a2785cc200317f5eecaaefaf7a0d99",
  "src/zipper.js": "fb8210c63ba4b41a0b99042b10d7dcc70352b0011792229387fffdf3ed612f30",
  "index.js": "33718d92ac331a7910d280205a29f290a8862f649898ecd2846188773fd27f1a",
  "server.js": "7fcf317258e5fc876c6fa6b6c4b1df6f7e6025225a19051c65d916db6b37a580"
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
