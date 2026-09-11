'use strict';

/**
 * Mux webhook: signature verification + event handling.
 *
 * Mux signs webhooks with `Mux-Signature: t=<unixTs>,v1=<hex hmac>` where the
 * HMAC-SHA256 is over `${t}.${rawBody}` using the webhook signing secret. That
 * requires the RAW request body, so the route must be registered with
 * express.raw() BEFORE express.json() (mirrors the Stripe webhook pattern).
 *
 * Env: MUX_WEBHOOK_SIGNING_SECRET (or MUX_WEBHOOK_SECRET).
 */
const crypto = require('crypto');
const mongo = require('../db/mongo');

function secret() {
  return String(process.env.MUX_WEBHOOK_SIGNING_SECRET || process.env.MUX_WEBHOOK_SECRET || '').trim();
}

/** Verify a Mux-Signature header against the raw body. */
function verifySignature(rawBody, header) {
  const s = secret();
  if (!s) return false;
  const parts = String(header || '')
    .split(',')
    .reduce((acc, kv) => {
      const idx = kv.indexOf('=');
      if (idx > 0) acc[kv.slice(0, idx).trim()] = kv.slice(idx + 1).trim();
      return acc;
    }, {});
  const t = parts.t;
  const v1 = parts.v1;
  if (!t || !v1) return false;
  const raw = Buffer.isBuffer(rawBody) ? rawBody.toString('utf8') : String(rawBody || '');
  const expected = crypto.createHmac('sha256', s).update(`${t}.${raw}`).digest('hex');
  try {
    const a = Buffer.from(v1, 'hex');
    const b = Buffer.from(expected, 'hex');
    return a.length === b.length && crypto.timingSafeEqual(a, b);
  } catch {
    return false;
  }
}

/** Apply a Mux event to the videos collection (asset ready / errored). */
async function handleEvent(evt) {
  const data = (evt && evt.data) || {};
  const videos = await mongo.getCollection('videos');
  if (!videos) return { applied: false, reason: 'no-store' };

  const findByUploadId = (uploadId) => (uploadId ? videos.findOne({ upload_id: uploadId }) : null);
  const findById = (id) => (id ? videos.findOne({ id: String(id) }) : null);

  if (evt.type === 'video.asset.ready') {
    const playbackId =
      Array.isArray(data.playback_ids) && data.playback_ids[0] ? data.playback_ids[0].id : null;
    let video = data.passthrough ? await findById(data.passthrough) : null;
    if (!video) video = await findByUploadId(data.upload_id);
    if (video) {
      await videos.updateOne(
        { id: video.id },
        {
          $set: {
            status: 'ready',
            asset_id: data.id || null,
            hls_url: playbackId ? `https://stream.mux.com/${playbackId}.m3u8` : null,
            mp4_url:
              playbackId && data.mp4_support === 'standard'
                ? `https://stream.mux.com/${playbackId}/high.mp4`
                : null,
            poster_url: playbackId
              ? `https://image.mux.com/${playbackId}/thumbnail.jpg?width=1080`
              : null,
            duration_seconds: Math.round(Number(data.duration || 0)),
          },
        },
      );
      return { applied: true, videoId: video.id };
    }
  } else if (evt.type === 'video.asset.errored' || evt.type === 'video.upload.errored') {
    const video = await findByUploadId(data.upload_id || data.id);
    if (video) {
      await videos.updateOne({ id: video.id }, { $set: { status: 'failed' } });
      return { applied: true, videoId: video.id, failed: true };
    }
  }
  return { applied: false };
}

module.exports = { secret, verifySignature, handleEvent };
