'use strict';

/**
 * Agora RTC token generation for mobile calls. Self-disables (enabled() ===
 * false) unless AGORA_APP_ID and AGORA_APP_CERTIFICATE are configured.
 */
const { RtcTokenBuilder, RtcRole } = require('agora-token');

function enabled() {
  return Boolean(process.env.AGORA_APP_ID && process.env.AGORA_APP_CERTIFICATE);
}

/**
 * Build an RTC token.
 * @returns {{token:string, uid:number, channel:string, appId:string, expire:number}}
 * @throws if Agora is not configured.
 */
function build({ channel, uid, role, ttl = 3600 }) {
  const appId = process.env.AGORA_APP_ID;
  const appCertificate = process.env.AGORA_APP_CERTIFICATE;
  if (!appId || !appCertificate) {
    const err = new Error('Calls are not configured (set AGORA_APP_ID and AGORA_APP_CERTIFICATE).');
    err.status = 503;
    throw err;
  }
  const ch = String(channel || 'kliq365-call');
  const numericUid = parseInt(uid, 10) || Math.floor(Math.random() * 100000);
  const rtcRole = String(role || 'subscriber').toLowerCase() === 'publisher' ? RtcRole.PUBLISHER : RtcRole.SUBSCRIBER;
  const token = RtcTokenBuilder.buildTokenWithUid(appId, appCertificate, ch, numericUid, rtcRole, ttl);
  return { token, uid: numericUid, channel: ch, appId, expire: ttl };
}

module.exports = { enabled, build };
