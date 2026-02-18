#!/usr/bin/env node
/**
 * Optimizes favicon.png: resizes to 48x48 and compresses.
 * Run: npm run optimize:assets (or node scripts/optimize-favicon.js)
 * Requires: npm i -D sharp
 */
import { readFile, writeFile } from 'fs/promises';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const publicDir = join(__dirname, '..', 'public');
const input = join(publicDir, 'favicon.png');
const output = join(publicDir, 'favicon.png');

async function optimize() {
  try {
    const sharp = (await import('sharp')).default;
    const buf = await readFile(input);
    const optimized = await sharp(buf)
      .resize(48, 48)
      .png({ compressionLevel: 9 })
      .toBuffer();
    await writeFile(output, optimized);
    console.log(`✓ Favicon optimized: ${(buf.length / 1024).toFixed(1)} KB → ${(optimized.length / 1024).toFixed(1)} KB`);
  } catch (err) {
    if (err.code === 'MODULE_NOT_FOUND') {
      console.warn('Skipping favicon optimization: run "npm i -D sharp" to enable');
    } else {
      console.warn('Favicon optimization skipped:', err.message);
    }
  }
}

optimize();
