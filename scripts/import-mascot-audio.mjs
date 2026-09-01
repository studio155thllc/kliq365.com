#!/usr/bin/env node
/**
 * Import a voiceover / audio clip for the dragon mascot.
 *
 * Usage:
 *   npm run import:mascot-audio -- path/to/clip.mp3
 *   npm run import:mascot-audio -- path/to/voice.mp4
 *   npm run import:mascot-audio -- path/to/clip.wav --replace-video path/to/full.mp4
 *
 * Copies the audio file to public/mascot/dragon-hero-audio.<ext>
 * so LoginWelcomeSplash + Showcase can play it next to the (possibly silent) video.
 */
import { copyFileSync, existsSync, mkdirSync, statSync, unlinkSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');
const outDir = path.join(root, 'public', 'mascot');

const ALLOWED = new Set(['.mp3', '.m4a', '.wav', '.ogg', '.aac', '.mp4']);

function usage(exit = 1) {
  console.error(`Usage:
  npm run import:mascot-audio -- <audio-or-mp4> [--replace-video <video.mp4>]

Accepted audio extensions: ${[...ALLOWED].join(', ')}
Output: public/mascot/dragon-hero-audio.<ext>
`);
  process.exit(exit);
}

const args = process.argv.slice(2);
if (!args.length || args.includes('-h') || args.includes('--help')) usage(args.length ? 0 : 1);

const src = path.resolve(args[0]);
const replaceIdx = args.indexOf('--replace-video');
const videoSrc = replaceIdx >= 0 ? path.resolve(args[replaceIdx + 1] || '') : null;

if (!existsSync(src) || !statSync(src).isFile()) {
  console.error(`File not found: ${src}`);
  process.exit(1);
}

const ext = path.extname(src).toLowerCase();
if (!ALLOWED.has(ext)) {
  console.error(`Unsupported extension "${ext}". Use one of: ${[...ALLOWED].join(', ')}`);
  process.exit(1);
}

mkdirSync(outDir, { recursive: true });

const dest = path.join(outDir, `dragon-hero-audio${ext}`);

// Remove prior companion clips so only one candidate wins HEAD probes.
for (const e of ALLOWED) {
  const prev = path.join(outDir, `dragon-hero-audio${e}`);
  if (existsSync(prev) && prev !== dest) {
    try {
      unlinkSync(prev);
    } catch {
      /* ignore */
    }
  }
}

copyFileSync(src, dest);
console.log(`Imported audio → ${path.relative(root, dest)} (${statSync(dest).size} bytes)`);

if (videoSrc) {
  if (!existsSync(videoSrc) || !statSync(videoSrc).isFile()) {
    console.error(`--replace-video file not found: ${videoSrc}`);
    process.exit(1);
  }
  if (path.extname(videoSrc).toLowerCase() !== '.mp4') {
    console.error('--replace-video must be an .mp4 file');
    process.exit(1);
  }
  const videoDest = path.join(outDir, 'dragon-hero.mp4');
  copyFileSync(videoSrc, videoDest);
  console.log(`Replaced video → ${path.relative(root, videoDest)} (${statSync(videoDest).size} bytes)`);
}

console.log(
  '\nNext: hard-refresh the site (or commit + deploy). Splash plays audio after login; Showcase plays on tap.',
);
