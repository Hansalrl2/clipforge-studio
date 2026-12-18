/**
 * ============================================================================
 *  CLIPFORGE STUDIO (v15.0.0)
 *  Author  : Hansalrl2
 *  Repo    : https://github.com/Hansalrl2/clipforge-studio
 *  Socials : YT/TikTok @xihanzalidclip | SnackVideo @xihanzalid | IG @yoyocnkg
 *  License : AGPL-3.0-only | Copyright (C) 2026 Hansalrl2
 * ============================================================================
 */
import fs from 'fs';
import path from 'path';
import archiver from 'archiver';

export function createResultZip(sourceDir, zipFilePath) {
  return new Promise((resolve, reject) => {
    const output = fs.createWriteStream(zipFilePath);
    const archive = archiver('zip', { zlib: { level: 6 } });

    output.on('close', () => {
      resolve({
        zipPath: zipFilePath,
        sizeMB: (archive.pointer() / (1024 * 1024)).toFixed(2)
      });
    });

    archive.on('warning', (err) => {
      if (err.code !== 'ENOENT') reject(err);
    });

    archive.on('error', (err) => reject(err));

    archive.pipe(output);
    archive.directory(sourceDir, path.basename(sourceDir));
    
    archive.append(
      `============================================================\n` +
      `  CLIPFORGE STUDIO v15.0.0 — OFFICIAL EXPORT PACKAGE\n` +
      `  Copyright (C) 2026 Hansalrl2 (@xihanzalidclip)\n` +
      `  GitHub  : https://github.com/Hansalrl2/clipforge-studio\n` +
      `  Web Hub : https://hansalrl2.github.io/clipforge-studio/\n` +
      `  License : GNU AGPLv3 | 100% Free & Zero Data Collection\n` +
      `============================================================\n`,
      { name: 'README_CLIPFORGE_WATERMARK.txt' }
    );
    archive.finalize();
  });
}
