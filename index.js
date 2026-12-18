#!/usr/bin/env node
/**
 * ============================================================================
 *  CLIPFORGE STUDIO (v22.0.0)
 *  Author  : Hansalrl2
 *  Repo    : https://github.com/Hansalrl2/clipforge-studio
 *  Socials : YT/TikTok @xihanzalidclip | SnackVideo @xihanzalid | IG @yoyocnkg
 *  License : AGPL-3.0-only | Copyright (C) 2026 Hansalrl2
 * ============================================================================
 */
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import readline from 'readline';
import chalk from 'chalk';
import ora from 'ora';
import { verifyAttribution, getLockedWatermark } from './src/attribution.js';
import { verifyIntegrity } from './src/integrity.js';
import {
  printBanner,
  resolveOutputRoot,
  resolveCookiesPath,
  readBatchLinks,
  makeSafeSlug
} from './src/utils.js';
import {
  fetchMetadata,
  downloadVideo4K,
  downloadAudioOnlyMP3,
  extractAudioMP3,
  downloadSubtitles
} from './src/downloader.js';
import { generateContentKit, formatContentTxt } from './src/aiGenerator.js';
import { createResultZip } from './src/zipper.js';

const configEnvPath = path.resolve('./config/api-keys.env');
if (fs.existsSync(configEnvPath)) {
  dotenv.config({ path: configEnvPath });
} else {
  dotenv.config();
}

verifyAttribution();
verifyIntegrity();

function ask(questionText) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    rl.question(questionText, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

async function processSingleUrl(url, mode, outputRoot, cookiesPath) {
  const metaSpinner = ora(`Fetching metadata: ${url}`).start();
  let metadata;
  try {
    metadata = await fetchMetadata(url, cookiesPath);
    metaSpinner.succeed(`Target: ${chalk.bold(metadata.title)} (${metadata.duration})`);
  } catch (err) {
    metaSpinner.fail('Metadata retrieval failed.');
    console.error(chalk.red(err.stderr || err.message));
    return false;
  }

  const slug = makeSafeSlug(metadata.title);
  const workDir = path.join(outputRoot, slug);
  fs.mkdirSync(workDir, { recursive: true });

  if (mode === 'mp3') {
    const mp3Spinner = ora('Downloading MP3 320kbps...').start();
    try {
      const mp3Path = await downloadAudioOnlyMP3(url, workDir, cookiesPath);
      if (!mp3Path) throw new Error('Output MP3 not found.');
      mp3Spinner.succeed(`Saved: ${mp3Path}`);
      return true;
    } catch (err) {
      mp3Spinner.fail('Audio download failed.');
      console.error(chalk.red(err.stderr || err.message));
      return false;
    }
  }

  const vidSpinner = ora('Downloading highest quality MP4 (up to 4K Ultra HD)...').start();
  let videoPath;
  try {
    videoPath = await downloadVideo4K(url, workDir, cookiesPath);
    if (!videoPath) throw new Error('Output MP4 not found.');
    vidSpinner.succeed(`Saved: ${path.basename(videoPath)}`);
  } catch (err) {
    vidSpinner.fail('Video download failed.');
    console.error(chalk.red(err.stderr || err.message));
    return false;
  }

  if (mode === 'mp4') {
    console.log(chalk.green.bold(`\nDone! MP4 saved to: ${videoPath}\n`));
    return true;
  }

  const mp3Spinner = ora('Extracting local MP3 320kbps via FFmpeg...').start();
  try {
    const mp3Path = await extractAudioMP3(videoPath, workDir);
    mp3Spinner.succeed(`Saved: ${path.basename(mp3Path)}`);
  } catch (err) {
    mp3Spinner.warn(`MP3 extraction skipped: ${err.message}`);
  }

  const subSpinner = ora('Fetching Indonesian subtitles...').start();
  const subtitleInfo = await downloadSubtitles(url, workDir, cookiesPath);
  if (subtitleInfo.srtPath) subSpinner.succeed(`Saved: ${path.basename(subtitleInfo.srtPath)}`);
  else subSpinner.info('No native subtitle track found; using metadata context.');

  const aiSpinner = ora('Generating AI Content Kit (multi-key failover)...').start();
  const kit = await generateContentKit(metadata, subtitleInfo);
  fs.writeFileSync(path.join(workDir, 'konten_lengkap.txt'), formatContentTxt(metadata, kit), 'utf-8');
  fs.writeFileSync(path.join(workDir, 'subtitle_indonesia.txt'), kit.subtitle_id || '', 'utf-8');
  aiSpinner.succeed(`Generated via ${kit.provider}`);

  const zipSpinner = ora('Packaging artifacts into ZIP archive...').start();
  const zipFilePath = path.join(outputRoot, `${slug}.zip`);
  const zipResult = await createResultZip(workDir, zipFilePath);
  zipSpinner.succeed(`Archive ready (${zipResult.sizeMB} MB): ${path.basename(zipResult.zipPath)}`);

  console.log(chalk.green.bold('\nPIPELINE COMPLETE'));
  console.log(chalk.white(`  Folder    : ${workDir}`));
  console.log(chalk.white(`  Archive   : ${zipResult.zipPath}`));
  console.log(chalk.magenta(`  Watermark : ${getLockedWatermark()}\n`));
  return true;
}

async function runBatch(outputRoot, cookiesPath) {
  const urls = readBatchLinks();
  if (urls.length === 0) {
    console.log(chalk.yellow('config/links.txt masih kosong.'));
    return;
  }
  console.log(chalk.cyan.bold(`Batch Queue: ${urls.length} URL(s)\n`));
  let success = 0;
  for (let i = 0; i < urls.length; i++) {
    console.log(chalk.yellow.bold(`--- [${i + 1}/${urls.length}] Processing ---`));
    if (await processSingleUrl(urls[i], 'full', outputRoot, cookiesPath)) success++;
  }
  console.log(chalk.green.bold(`Batch finished: ${success}/${urls.length} completed.`));
}

async function main() {
  printBanner();
  const outputRoot = resolveOutputRoot();
  const cookiesPath = resolveCookiesPath();

  const arg = process.argv[2];
  if (arg === '--batch' || arg === '-b') return runBatch(outputRoot, cookiesPath);
  if (arg && /^https?:\/\//i.test(arg)) return processSingleUrl(arg, 'full', outputRoot, cookiesPath);

  console.log(chalk.white.bold('Select CLI Mode (atau jalankan "npm start" untuk versi Web App):'));
  console.log(chalk.cyan('  [1] Full Pipeline (MP4 4K + MP3 320K + Sub ID + AI Kit + ZIP)'));
  console.log(chalk.cyan('  [2] Video Only (MP4 up to 4K Ultra HD)'));
  console.log(chalk.cyan('  [3] Audio Only (MP3 320kbps)'));
  console.log(chalk.cyan('  [4] Batch Queue (config/links.txt)\n'));

  const choice = await ask(chalk.green.bold('Mode [1-4, default 1]: '));
  if (choice === '4') return runBatch(outputRoot, cookiesPath);
  const mode = ({ '1': 'full', '2': 'mp4', '3': 'mp3', '': 'full' })[choice] || 'full';

  const url = await ask(chalk.green.bold('Target URL: '));
  if (!url || !/^https?:\/\//i.test(url)) {
    console.error(chalk.red('Invalid URL.'));
    process.exit(1);
  }
  await processSingleUrl(url, mode, outputRoot, cookiesPath);
}

main().catch((err) => {
  console.error(chalk.red('Fatal error:'), err);
  process.exit(1);
});
