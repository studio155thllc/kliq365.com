'use strict';

/**
 * JWT + refresh-token helpers for the mobile API.
 *
 * Access tokens are short-lived JWTs signed with the shared JWT_SECRET so they
 * verify against the existing web authMiddleware. Refresh tokens are opaque
 * random strings; only their SHA-256 hash is ever persisted.
 */
const jwt = require('jsonwebtoken');
const crypto = require('crypto');

const ACCESS_TTL_SEC = 3600; // 1h
const REFRESH_TTL_DAYS = 60;

function createTokenManager({ JWT_SECRET }) {
  if (!JWT_SECRET) throw new Error('tokenManager requires JWT_SECRET');

  return {
    ACCESS_TTL_SEC,
    REFRESH_TTL_DAYS,

    /** Sign a 1h access token compatible with the existing authMiddleware. */
    issueAccess(userId) {
      return jwt.sign({ userId: String(userId) }, JWT_SECRET, { expiresIn: ACCESS_TTL_SEC });
    },

    /** Verify an access token; returns the decoded payload or null. */
    verifyAccess(token) {
      try {
        return jwt.verify(String(token || ''), JWT_SECRET);
      } catch (_) {
        return null;
      }
    },

    /** Generate a fresh opaque refresh token (return the raw value to the client). */
    newRefreshToken() {
      return crypto.randomBytes(48).toString('hex');
    },

    /** SHA-256 hash used when persisting refresh tokens. */
    hash(value) {
      return crypto.createHash('sha256').update(String(value)).digest('hex');
    },

    /** ISO expiry timestamp for a newly-issued refresh token. */
    refreshExpiry() {
      return new Date(Date.now() + REFRESH_TTL_DAYS * 86400000).toISOString();
    },
  };
}

module.exports = { createTokenManager, ACCESS_TTL_SEC, REFRESH_TTL_DAYS };
