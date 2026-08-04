/**
 * Resize + WebP compress before saving to disk / serving uploads.
 */
let sharp;
try {
  sharp = require('sharp');
} catch (_) {
  sharp = null;
}

const MAX_EDGE = 1920;
const WEBP_QUALITY = 82;

/**
 * @param {string} filepath
 * @param {string} [mimetype]
 * @returns {Promise<{ filepath: string, filename: string, mimetype: string, optimized: boolean }>}
 */
async function optimizeImageFile(filepath, mimetype = '') {
  const type = String(mimetype || '').toLowerCase();
  if (!sharp || !type.startsWith('image/') || type === 'image/gif') {
    return {
      filepath,
      filename: require('path').basename(filepath),
      mimetype,
      optimized: false,
    };
  }
  const path = require('path');
  const fs = require('fs');
  const dir = path.dirname(filepath);
  const base = path.basename(filepath, path.extname(filepath));
  const outName = `${base}.webp`;
  const outPath = path.join(dir, outName);
  try {
    await sharp(filepath)
      .rotate()
      .resize({
        width: MAX_EDGE,
        height: MAX_EDGE,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({ quality: WEBP_QUALITY })
      .toFile(outPath);
    if (outPath !== filepath && fs.existsSync(filepath)) {
      try {
        fs.unlinkSync(filepath);
      } catch (_) {
        /* ignore */
      }
    }
    return {
      filepath: outPath,
      filename: outName,
      mimetype: 'image/webp',
      optimized: true,
    };
  } catch (err) {
    console.warn('[optimizeImage] sharp failed, keeping original:', err?.message || err);
    return {
      filepath,
      filename: path.basename(filepath),
      mimetype,
      optimized: false,
    };
  }
}

module.exports = { optimizeImageFile };
