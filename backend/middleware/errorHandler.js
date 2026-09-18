'use strict';

/**
 * Catch-all error handler for the mobile router. Forwards unexpected errors to
 * GlitchTip/Sentry (when configured) and returns a consistent JSON error body.
 */
function createErrorHandler({ sentryCapture } = {}) {
  // eslint-disable-next-line no-unused-vars -- Express identifies error handlers by arity (4 args).
  return function errorHandler(err, req, res, next) {
    const status = err && err.status ? err.status : 500;
    if (status >= 500 && typeof sentryCapture === 'function') {
      try {
        sentryCapture(err, { source: 'mobile', path: req.originalUrl, method: req.method });
      } catch (_) {
        /* never let reporting throw */
      }
    }
    if (res.headersSent) return next(err);
    return res.status(status).json({ error: (err && err.message) || 'Internal server error' });
  };
}

module.exports = { createErrorHandler };
