'use strict';

/**
 * JWT helpers for the mobile API.
 *
 * Access tokens are short-lived JWTs signed with the shared JWT_SECRET so they
 * verify against the existing web authMiddleware. Refresh tokens are separate
 * JWTs signed with REFRESH_TOKEN_SECRET (falling back to a derived secret), and
 * are additionally tracked in a store (Redis-preferred, DB fallback) so they can
 * be revoked on logout.
 */
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const ACCESS_TTL_SEC = 3600; // 1h
const REFRESH_TTL_DAYS = Number(process.env.MOBILE_REFRESH_TTL_DAYS) || 7;

function createTokenManager({ JWT_SECRET }) {
  if (!JWT_SECRET) throw new Error('tokenManager requires JWT_SECRET');
  const refreshSecret = process.env.REFRESH_TOKEN_SECRET || `${JWT_SECRET}_refresh`;

  return {
    ACCESS_TTL_SEC,
    REFRESH_TTL_DAYS,

    /** Sign a 1h access token compatible with the existing authMiddleware. */
    issueAccess(userId, deviceId) {
      return jwt.sign(
        { userId: String(userId), user_id: String(userId), device_id: deviceId || null },
        JWT_SECRET,
        { expiresIn: ACCESS_TTL_SEC },
      );
    },

    /** Verify an access token; returns the decoded payload or null. */
    verifyAccess(token) {
      try {
        return jwt.verify(String(token || ''), JWT_SECRET);
      } catch (_) {
        return null;
      }
    },

    /** Sign a refresh token (separate secret + longer TTL). */
    issueRefresh(userId, deviceId) {
      return jwt.sign(
        { user_id: String(userId), device_id: deviceId || null, type: 'refresh' },
        refreshSecret,
        { expiresIn: `${REFRESH_TTL_DAYS}d` },
      );
    },

    /** Verify a refresh token's signature + expiry; returns payload or null. */
    verifyRefresh(token) {
      try {
        return jwt.verify(String(token || ''), refreshSecret);
      } catch (_) {
        return null;
      }
    },

    /** SHA-256 hash used as the store key for a refresh token. */
    hash(value) {
      return crypto.createHash('sha256').update(String(value)).digest('hex');
    },

    /** Refresh TTL in seconds (for Redis setEx). */
    refreshTtlSec() {
      return REFRESH_TTL_DAYS * 86400;
    },

    /** ISO expiry timestamp (for the DB-fallback store). */
    refreshExpiry() {
      return new Date(Date.now() + REFRESH_TTL_DAYS * 86400000).toISOString();
    },
  };
}

module.exports = { createTokenManager, ACCESS_TTL_SEC, REFRESH_TTL_DAYS };
