/**
 * Prefer Vercel Blob for durable CDN uploads (works across Railway replicas).
 * Falls back to local disk URL when BLOB_READ_WRITE_TOKEN is unset.
 */
const fs = require('fs');
const path = require('path');

async function uploadBufferToBlob(buffer, { filename, contentType }) {
  const token = process.env.BLOB_READ_WRITE_TOKEN && String(process.env.BLOB_READ_WRITE_TOKEN).trim();
  if (!token) return null;

  let put;
  try {
    ({ put } = require('@vercel/blob'));
  } catch {
    console.warn('[blob] @vercel/blob not installed — using local /uploads');
    return null;
  }

  const safeName = String(filename || `upload-${Date.now()}`).replace(/[^a-zA-Z0-9._-]/g, '_');
  const pathname = `uploads/${Date.now()}-${safeName}`;
  const blob = await put(pathname, buffer, {
    access: 'public',
    contentType: contentType || undefined,
    addRandomSuffix: true,
    token,
  });
  return {
    url: blob.url,
    pathname: blob.pathname,
    contentType,
  };
}

async function uploadLocalFileToBlobOrDisk(file, { reqBaseUrl }) {
  const buffer = fs.readFileSync(file.path);
  const blob = await uploadBufferToBlob(buffer, {
    filename: file.filename || file.originalname,
    contentType: file.mimetype,
  });
  if (blob) {
    try {
      fs.unlinkSync(file.path);
    } catch {
      /* ignore */
    }
    return {
      url: blob.url,
      file_url: blob.url,
      contentType: blob.contentType || file.mimetype,
      storage: 'blob',
    };
  }

  const allowDisk =
    process.env.NODE_ENV !== 'production' || process.env.ALLOW_DISK_UPLOADS === 'true';
  if (!allowDisk) {
    try {
      fs.unlinkSync(file.path);
    } catch {
      /* ignore */
    }
    const err = new Error(
      'Durable blob storage is not configured. Set BLOB_READ_WRITE_TOKEN on the API host.',
    );
    err.status = 503;
    throw err;
  }

  const fileUrl = `${reqBaseUrl}/uploads/${file.filename}`;
  return {
    url: fileUrl,
    file_url: fileUrl,
    contentType: file.mimetype,
    storage: 'disk',
  };
}

module.exports = { uploadBufferToBlob, uploadLocalFileToBlobOrDisk };
