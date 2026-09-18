'use strict';

/**
 * Express error handler — reports to GlitchTip/Sentry and returns JSON.
 */
function createMobileErrorHandler(deps) {
  const { sentryCapture } = deps;

  return function mobileErrorHandler(err, req, res, _next) {
    if (err?.body && typeof err.body === 'object') {
      sentryCapture(err, { path: req.originalUrl, mobile: req.mobile });
      return res.status(err.status || 500).json(err.body);
    }

    sentryCapture(err, {
      path: req.originalUrl,
      mobile: req.mobile,
      method: req.method,
    });

    const status = err.status || err.statusCode || 500;
    return res.status(status).json({
      message: err.message || 'Internal server error',
    });
  };
}

module.exports = { createMobileErrorHandler };
