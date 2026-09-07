/**
 * Resize + WebP compress images before Blob/CDN upload (feed-friendly sizes).
 * GIFs left untouched to preserve animation.
 */
import sharp from 'sharp';

const MAX_EDGE = 1920;
const WEBP_QUALITY = 82;

/**
 * @param {Buffer} buffer
 * @param {string} [mimetype]
 * @returns {Promise<{ buffer: Buffer, contentType: string, ext: string|null }>}
 */
export async function optimizeImageBuffer(buffer, mimetype = '') {
  const type = String(mimetype || '').toLowerCase();
  if (!type.startsWith('image/') || type === 'image/gif') {
    return { buffer, contentType: mimetype || 'application/octet-stream', ext: null };
  }
  try {
    const out = await sharp(buffer)
      .rotate()
      .resize({
        width: MAX_EDGE,
        height: MAX_EDGE,
        fit: 'inside',
        withoutEnlargement: true,
      })
      .webp({ quality: WEBP_QUALITY })
      .toBuffer();
    return { buffer: out, contentType: 'image/webp', ext: '.webp' };
  } catch (err) {
    console.warn('[optimizeImage] sharp failed, uploading original:', err?.message || err);
    return { buffer, contentType: mimetype || 'application/octet-stream', ext: null };
  }
}
