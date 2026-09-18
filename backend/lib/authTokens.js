'use strict';

const crypto = require('crypto');

const ACCESS_EXPIRES_SEC = Number(process.env.MOBILE_ACCESS_TOKEN_SEC) || 3600;
const REFRESH_TTL_MS = Number(process.env.MOBILE_REFRESH_TOKEN_DAYS || 90) * 86_400_000;

/** @type {Array<object>} in-memory fallback */
const memoryRefreshTokens = [];

function hashToken(raw) {
  return crypto.createHash('sha256').update(String(raw)).digest('hex');
}

function sanitizeUser(user) {
  if (!user || typeof user !== 'object') return null;
  const { password, ...out } = user;
  return out;
}

async function getRefreshCol(mongo) {
  return mongo.getCollection('refresh_tokens');
}

async function storeRefreshToken(mongo, { userId, deviceId, refreshToken, platform, appVersion }) {
  const tokenHash = hashToken(refreshToken);
  const now = new Date().toISOString();
  const expiresAtDate = new Date(Date.now() + REFRESH_TTL_MS);
  const doc = {
    token_hash: tokenHash,
    user_id: String(userId),
    device_id: String(deviceId || 'unknown'),
    platform: platform || null,
    app_version: appVersion || null,
    created_at: now,
    expires_at: expiresAtDate,
    revoked_at: null,
  };

  const col = await getRefreshCol(mongo);
  if (col) {
    await col.deleteMany({ user_id: String(userId), device_id: String(deviceId || 'unknown') });
    await col.insertOne(doc);
    return doc;
  }

  for (let i = memoryRefreshTokens.length - 1; i >= 0; i -= 1) {
    const row = memoryRefreshTokens[i];
    if (row.user_id === String(userId) && row.device_id === String(deviceId || 'unknown')) {
      memoryRefreshTokens.splice(i, 1);
    }
  }
  memoryRefreshTokens.push(doc);
  return doc;
}

async function findRefreshToken(mongo, refreshToken) {
  const tokenHash = hashToken(refreshToken);
  const col = await getRefreshCol(mongo);
  let row = null;
  if (col) {
    row = await col.findOne({ token_hash: tokenHash, revoked_at: null });
  } else {
    row = memoryRefreshTokens.find((t) => t.token_hash === tokenHash && !t.revoked_at) || null;
  }
  if (!row) return null;
  if (row.expires_at && new Date(row.expires_at).getTime() <= Date.now()) return null;
  return row;
}

async function revokeRefreshToken(mongo, refreshToken) {
  const tokenHash = hashToken(refreshToken);
  const now = new Date().toISOString();
  const col = await getRefreshCol(mongo);
  if (col) {
    await col.updateOne({ token_hash: tokenHash }, { $set: { revoked_at: now } });
    return;
  }
  const row = memoryRefreshTokens.find((t) => t.token_hash === tokenHash);
  if (row) row.revoked_at = now;
}

async function revokeDeviceTokens(mongo, userId, deviceId) {
  const now = new Date().toISOString();
  const col = await getRefreshCol(mongo);
  if (col) {
    await col.updateMany(
      { user_id: String(userId), device_id: String(deviceId) },
      { $set: { revoked_at: now } },
    );
    return;
  }
  for (const row of memoryRefreshTokens) {
    if (row.user_id === String(userId) && row.device_id === String(deviceId)) {
      row.revoked_at = now;
    }
  }
}

function issueAccessToken(jwt, jwtSecret, userId) {
  return jwt.sign({ userId, kind: 'mobile' }, jwtSecret, { expiresIn: ACCESS_EXPIRES_SEC });
}

function createRefreshToken() {
  return crypto.randomBytes(48).toString('base64url');
}

module.exports = {
  ACCESS_EXPIRES_SEC,
  sanitizeUser,
  storeRefreshToken,
  findRefreshToken,
  revokeRefreshToken,
  revokeDeviceTokens,
  issueAccessToken,
  createRefreshToken,
};
