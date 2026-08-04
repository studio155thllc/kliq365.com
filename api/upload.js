/**
 * Vercel serverless: POST /api/upload
 * Accepts multipart/form-data with field "file". Optimizes images, uploads to Vercel Blob.
 *
 * Requires: BLOB_READ_WRITE_TOKEN in Vercel env (create a Blob store in Project → Storage).
 * Limit: 4.5 MB per request (Vercel body limit). For larger files use client uploads.
 */
import { put } from '@vercel/blob';
import formidable from 'formidable';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { optimizeImageBuffer } from './_lib/optimizeImage.js';

function parseForm(req) {
  return new Promise((resolve, reject) => {
    const form = formidable({
      uploadDir: os.tmpdir(),
      // Match src/constants/profileUpload.js — raise Vercel function memory/body limit if uploads fail with 413.
      maxFileSize: 15 * 1024 * 1024,
      keepExtensions: true,
    });
    form.parse(req, (err, fields, files) => {
      if (err) reject(err);
      else resolve({ fields, files });
    });
  });
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return res.status(503).json({
      error: 'Upload not configured',
      message: 'Set BLOB_READ_WRITE_TOKEN in Vercel (Storage → Blob store).',
    });
  }

  try {
    const { files } = await parseForm(req);
    const file = files?.file?.[0] || files?.file;
    if (!file || !file.filepath) {
      return res.status(400).json({ error: 'No file in field "file"' });
    }

    const originalName = file.originalFilename || `upload-${Date.now()}`;
    let buffer = fs.readFileSync(file.filepath);
    fs.unlinkSync(file.filepath);

    const optimized = await optimizeImageBuffer(buffer, file.mimetype);
    buffer = optimized.buffer;

    let safeName = originalName.replace(/[^a-zA-Z0-9._-]/g, '_');
    if (optimized.ext) {
      const base = path.basename(safeName, path.extname(safeName));
      safeName = `${base}${optimized.ext}`;
    }

    const pathname = `uploads/${Date.now()}-${safeName}`;

    // Public Blob store → CDN URLs for <img>. Private store → use /api/serve-blob.
    const blob = await put(pathname, buffer, {
      access: 'public',
      contentType: optimized.contentType || file.mimetype || undefined,
      addRandomSuffix: true,
    });

    res.setHeader('Content-Type', 'application/json');
    return res.status(200).json({
      url: blob.url,
      pathname: blob.pathname,
      contentType: optimized.contentType,
      optimized: Boolean(optimized.ext),
    });
  } catch (err) {
    console.error('Upload error:', err);
    return res.status(500).json({
      error: 'Upload failed',
      message: err.message || 'Unknown error',
    });
  }
}

export const config = {
  api: {
    bodyParser: false,
  },
};
