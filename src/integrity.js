/**
 * ============================================================================
 *  CLIPFORGE STUDIO v22.0.0 — 100% FREE & OPEN-SOURCE (ANTI-RECODE LOCKED)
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
  "SECURITY.md": "a99630a87f00f5e0839d6136d050bec023571cd386721b1574ff0af086ac6f68",
  ".github/CODEOWNERS": "22688baea111d3c174318c17ba87d8abdfb8f9755ee6edbd8881340ee47e76ce",
  "src/attribution.js": "f88eb3e31c4695c2c37668c119284561b28d96caa7641b21638685374a4e63e8",
  "src/utils.js": "8d627232b3e59af7a91322354675b3c2338ab8b72a7c1b7135ce76b9f3637dba",
  "src/deviceEngine.js": "1707d808641ce18bf2a8647ab4f54fc87c9049adcf047a5b61fec2108c1a8576",
  "src/cookieVault.js": "c14f80559c654f81172d9f74367faa89f7032fa4300a82fc4efdf9ff139d6cbe",
  "src/aiStudio.js": "223289eed09dd6c9aec41cc7f28e1a33b576a86e4853bbbf60a47a48cdee82ed",
  "src/mailerEngine.js": "e0445149aa9f82840454cabdd9b5dbd0c846eeb865173297833b7ba0171552d8",
  "src/licenseEngine.js": "fa50b3d46fbf6d57a5e81e8bb320783be83b86260679f8fb31399e28a31657bf",
  "src/devMode.js": "daed82e9eb12f3d1b8d3fba237942a0acb79d8e9830292dd9d017fea787950a6",
  "src/plugins.js": "4ceb3379c3400264d92e04f5c7662dbc0a1ec847f1b468ba05061e5a3fa0ca1f",
  "src/offlineAgent.js": "83f5531cbb3039b2e9c1ff7a5d61d4ff12462266414ae7f8d07bc5c6f016f347",
  "src/entertainmentHub.js": "ba86691adb02ae543e672d3552f6970e602de3cddf99604cdbc7db489b991030",
  "src/waStickerEngine.js": "90f655a221a031d6d77bbb71d81f47f06ad2204eb7955482da6b9fad8c18a922",
  "src/scraperDownloader.js": "21e3c646070a1f79ec9ed079da7bf05bdce19e7d57054e082accf136f8a0ef66",
  "src/powerControl.js": "9f254cd8d856bba50681bd19bd39acaf9188630a1416494afc668f39d31f8b84",
  "src/terminalProgress.js": "7946d259d25f162ba4a3f186ac85a5232da56788bc4e1c853f8f7ad1f18d69cc",
  "src/offlineAiPack5GB.js": "c5e1cd0411fbabb829c4b38be0120d00d75456a1ead5b1ff0737fe131b22bd9d",
  "src/errorReporter.js": "4300fd2081b8e4c940f442eda7420707641cf29f47972dfd155064ae3d9e2d90",
  "src/downloader.js": "d1c2f9ebe50a2bc8d58dd3242392aafd8e0e11e865811d0be0d11ffa0325ed4b",
  "src/clipper.js": "240e6041258cae33030246fda6a10f268c2493e7f095768be11813dc5375682d",
  "src/aiGenerator.js": "0640d30fb93553c9a14a25d6a4067756de07a561313911709fd1ec60e80b2949",
  "src/musicGenerator.js": "6e715a8df5145135e7fa152a94cf756c7121ac6a7dd14961ba9f2c4d0ce3161b",
  "src/zipper.js": "2b39d3605ac53ccca24bb248ffe3b11a11318e605ede4ffb2a4895216bfa1102",
  "index.js": "c622ea97f7de4ec5ce9ede059f93e9a97aac097edbcf7706a4c09d70e269d962",
  "server.js": "a039bdb7a514cfdef39cd550f8f293984d595f4c6d446266e52fc0918af465bb"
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
      console.error('File inti, SECURITY.md, CODEOWNERS, atau LICENSE GNU AGPLv3 dimodifikasi. Eksekusi dihentikan.');
      console.error('Official source: https://github.com/Hansalrl2/clipforge-studio\n');
      process.exit(1);
    }
  }
  return true;
}
