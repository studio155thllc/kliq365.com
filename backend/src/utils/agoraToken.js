'use strict';

const { RtcTokenBuilder, RtcRole } = require('agora-token');

const AGORA_TOKEN_EXPIRE_SEC = Number(process.env.AGORA_TOKEN_EXPIRE_SEC) || 3600;

function buildAgoraRtcToken({ channel, uid, role }) {
  const appId = process.env.AGORA_APP_ID;
  const appCertificate = process.env.AGORA_APP_CERTIFICATE;
  if (!appId || !appCertificate) {
    const err = new Error('Agora not configured');
    err.status = 503;
    err.body = {
      error: 'Agora not configured',
      message: 'Set AGORA_APP_ID and AGORA_APP_CERTIFICATE.',
    };
    throw err;
  }

  const channelName = channel || 'kliq365-live';
  const numericUid = parseInt(uid || '0', 10) || Math.floor(Math.random() * 100000);
  const roleStr = String(role || 'subscriber').toLowerCase();
  const rtcRole = roleStr === 'publisher' ? RtcRole.PUBLISHER : RtcRole.SUBSCRIBER;

  const token = RtcTokenBuilder.buildTokenWithUid(
    appId,
    appCertificate,
    String(channelName),
    numericUid,
    rtcRole,
    AGORA_TOKEN_EXPIRE_SEC,
  );

  return {
    token,
    uid: numericUid,
    channel: String(channelName),
    appId,
    expire: AGORA_TOKEN_EXPIRE_SEC,
  };
}

module.exports = {
  AGORA_TOKEN_EXPIRE_SEC,
  buildAgoraRtcToken,
};
