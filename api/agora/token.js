/**
 * Vercel serverless: /api/agora/token
 * GET: Generate RTC token for Agora video streaming
 * Query: channel, uid, role=publisher|subscriber
 *
 * Env: AGORA_APP_ID, AGORA_APP_CERTIFICATE
 */

import { RtcTokenBuilder, RtcRole } from 'agora-token';

const APP_ID = process.env.AGORA_APP_ID;
const APP_CERTIFICATE = process.env.AGORA_APP_CERTIFICATE;
const TOKEN_EXPIRE = 3600; // 1 hour

export default async function handler(req, res) {
  res.setHeader('Content-Type', 'application/json');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  if (!APP_ID || !APP_CERTIFICATE) {
    return res.status(503).json({
      error: 'Agora not configured',
      message: 'Set AGORA_APP_ID and AGORA_APP_CERTIFICATE in Vercel env.',
    });
  }

  const channel = req.query.channel || 'kliq365-live';
  const uid = parseInt(req.query.uid || '0', 10) || Math.floor(Math.random() * 100000);
  const roleStr = (req.query.role || 'subscriber').toLowerCase();
  const role = roleStr === 'publisher' ? RtcRole.PUBLISHER : RtcRole.SUBSCRIBER;

  try {
    const token = RtcTokenBuilder.buildTokenWithUid(
      APP_ID,
      APP_CERTIFICATE,
      channel,
      uid,
      role,
      TOKEN_EXPIRE
    );

    return res.status(200).json({
      token,
      uid,
      channel,
      appId: APP_ID,
      expire: TOKEN_EXPIRE,
    });
  } catch (err) {
    console.error('Agora token error:', err);
    return res.status(500).json({
      error: 'Token generation failed',
      message: err?.message || 'Unknown error',
    });
  }
}
