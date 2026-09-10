/**
 * Vercel serverless: POST /api/uploads/avatar
 * Accepts JSON { base64, filename? } where base64 is a data: URL. Validates
 * type/size, scopes the object by user id (decoded from the bearer token), and
 * uploads to Vercel Blob. Mirrors the Express route in backend/server.js so the
 * same contract works in local dev (Express) and production (this function).
 *
 * Requires: BLOB_READ_WRITE_TOKEN in Vercel env (Project → Storage → Blob).
 * Note: Vercel's platform request-body cap still applies (~4.5MB on Hobby), so
 * very large images may need a client-side downscale; typical avatars are fine.
 */
import { put } from '@vercel/blob';

const ALLOWED_TYPES = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};
const MAX_SIZE_MB = 5;

/** Best-effort user id from the JWT payload (no verification needed — the object
 *  is public and the id only scopes the storage path). */
function userIdFromAuth(req) {
  try {
    const header = req.headers.authorization || '';
    const token = header.replace(/^Bearer\s+/i, '').trim();
    if (!token) return 'anon';
    const payload = JSON.parse(Buffer.from(token.split('.')[1] || '', 'base64').toString('utf8'));
    const id = String(payload.userId || payload.id || payload.sub || 'anon');
    return id.replace(/[^a-zA-Z0-9._-]/g, '_') || 'anon';
  } catch {
    return 'anon';
  }
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return res.status(503).json({
      error: 'Image uploads are not configured yet.',
      message: 'Set BLOB_READ_WRITE_TOKEN in Vercel (Storage → Blob store).',
    });
  }

  try {
    const { base64 } = req.body || {};
    if (!base64 || typeof base64 !== 'string' || !base64.startsWith('data:')) {
      return res.status(400).json({ error: 'Invalid image data' });
    }
    const [meta, data] = base64.split(';base64,');
    if (!meta || !data) {
      return res.status(400).json({ error: 'Malformed base64 image' });
    }
    const contentType = meta.replace('data:', '').trim();
    const ext = ALLOWED_TYPES[contentType];
    if (!ext) {
      return res.status(400).json({ error: 'Only JPEG, PNG, WebP, or GIF images allowed' });
    }
    const buffer = Buffer.from(data, 'base64');
    if (buffer.length / (1024 * 1024) > MAX_SIZE_MB) {
      return res.status(413).json({ error: `Image must be under ${MAX_SIZE_MB}MB` });
    }

    const userId = userIdFromAuth(req);
    const key = `avatars/${userId}/${Date.now()}.${ext}`;
    const blob = await put(key, buffer, {
      access: 'public',
      contentType,
      addRandomSuffix: true,
    });

    res.setHeader('Content-Type', 'application/json');
    return res.status(200).json({ url: blob.url, pathname: blob.pathname });
  } catch (err) {
    console.error('Avatar upload error:', err);
    return res.status(500).json({ error: 'Upload failed. Please try again.' });
  }
}

export const config = {
  api: {
    bodyParser: { sizeLimit: '10mb' },
  },
};
