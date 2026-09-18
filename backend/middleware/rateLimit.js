'use strict';

/**
 * Per-device in-memory rate limiter for the mobile API. Keyed by the
 * X-Device-ID header (falling back to client IP). A fixed-window counter is
 * sufficient for abuse protection; when scaled to multiple replicas each holds
 * its own window, which is acceptable for this coarse guard.
 */
function createRateLimit({ windowMs = 60_000, max = 300 } = {}) {
  /** @type {Map<string, { count: number, resetAt: number }>} */
  const buckets = new Map();

  // Opportunistic cleanup so the map does not grow unbounded.
  const sweep = () => {
    const now = Date.now();
    for (const [key, b] of buckets) if (b.resetAt <= now) buckets.delete(key);
  };
  const timer = setInterval(sweep, windowMs);
  if (timer.unref) timer.unref();

  return function rateLimit(req, res, next) {
    const key = String(req.headers['x-device-id'] || req.ip || 'unknown');
    const now = Date.now();
    let b = buckets.get(key);
    if (!b || b.resetAt <= now) {
      b = { count: 0, resetAt: now + windowMs };
      buckets.set(key, b);
    }
    b.count += 1;
    const remaining = Math.max(0, max - b.count);
    res.set('X-RateLimit-Limit', String(max));
    res.set('X-RateLimit-Remaining', String(remaining));
    res.set('X-RateLimit-Reset', String(Math.ceil(b.resetAt / 1000)));
    if (b.count > max) {
      res.set('Retry-After', String(Math.ceil((b.resetAt - now) / 1000)));
      return res.status(429).json({ error: 'Too many requests', retry_after: Math.ceil((b.resetAt - now) / 1000) });
    }
    return next();
  };
}

module.exports = { createRateLimit };
