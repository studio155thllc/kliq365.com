/**
 * GET /api/serve-blob?url=<private-blob-url>
 * Streams a private Vercel Blob so <img> tags can display profile/cover photos.
 * Only allows URLs from *.private.blob.vercel-storage.com.
 */
import { get } from '@vercel/blob';
import { Readable } from 'stream';

const ALLOWED_HOST = 'private.blob.vercel-storage.com';

function isPrivateBlobUrl(url) {
  if (!url || typeof url !== 'string') return false;
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && u.hostname.endsWith(ALLOWED_HOST);
  } catch {
    return false;
  }
}

export default async function handler(req, res) {
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const url = typeof req.url === 'string' ? new URL(req.url, 'http://localhost').searchParams.get('url') : null;
  if (!url || !isPrivateBlobUrl(url)) {
    return res.status(400).json({ error: 'Missing or invalid url (must be private Vercel Blob URL)' });
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return res.status(503).json({ error: 'Blob not configured' });
  }

  try {
    const result = await get(url, { access: 'private' });
    if (!result || result.statusCode !== 200) {
      return res.status(404).send('Not found');
    }
    res.setHeader('Content-Type', result.blob.contentType || 'application/octet-stream');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-cache');
    if (result.blob.etag) res.setHeader('ETag', result.blob.etag);
    const nodeStream = Readable.fromWeb(result.stream);
    nodeStream.pipe(res);
    return;
  } catch (err) {
    console.error('serve-blob error:', err);
    return res.status(500).json({ error: 'Failed to serve blob' });
  }
}
