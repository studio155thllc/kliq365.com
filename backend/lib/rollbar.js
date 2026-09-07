/**
 * Optional Rollbar error reporting when ROLLBAR_ACCESS_TOKEN is set.
 * Uses Rollbar's HTTP API (no extra package required).
 */
function reportError(err, req) {
  const token = process.env.ROLLBAR_ACCESS_TOKEN && String(process.env.ROLLBAR_ACCESS_TOKEN).trim();
  if (!token) return;

  const message = err?.message || String(err);
  const payload = {
    access_token: token,
    data: {
      environment: process.env.NODE_ENV || 'production',
      level: 'error',
      timestamp: Math.floor(Date.now() / 1000),
      platform: 'server',
      language: 'javascript',
      framework: 'express',
      server: {
        host: process.env.RAILWAY_PRIVATE_DOMAIN || process.env.HOSTNAME || 'api',
        root: '/app',
      },
      body: {
        message: {
          body: message,
        },
      },
      request: req
        ? {
            url: req.originalUrl,
            method: req.method,
            user_ip: req.ip,
          }
        : undefined,
      custom: {
        stack: err?.stack || undefined,
      },
    },
  };

  fetch('https://api.rollbar.com/api/1/item/', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  }).catch(() => {
    /* never crash on telemetry */
  });
}

function installExpressErrorHandler(app) {
  app.use((err, req, res, next) => {
    console.error('[api-error]', err?.message || err);
    reportError(err, req);
    if (res.headersSent) return next(err);
    res.status(500).json({ message: err?.message || 'Internal server error' });
  });
}

module.exports = { reportError, installExpressErrorHandler };
