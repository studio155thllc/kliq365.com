/**
 * Optional error tracking — Sentry or GlitchTip (Sentry-SDK compatible).
 * Enable with SENTRY_DSN or GLITCHTIP_DSN. No-op when unset or package missing.
 */
let _sentry = null;

function initSentry() {
  // GlitchTip is Sentry-SDK compatible: GLITCHTIP_DSN works as a SENTRY_DSN.
  const dsn =
    (process.env.SENTRY_DSN && String(process.env.SENTRY_DSN).trim()) ||
    (process.env.GLITCHTIP_DSN && String(process.env.GLITCHTIP_DSN).trim());
  if (!dsn) return null;
  try {
    // Optional dependency — install @sentry/node on the API image when enabling APM.
    // eslint-disable-next-line import/no-extraneous-dependencies
    const Sentry = require('@sentry/node');
    Sentry.init({
      dsn,
      environment: process.env.NODE_ENV || 'development',
      tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE || 0.05),
    });
    _sentry = Sentry;
    console.log('✅ Error tracking initialized (Sentry/GlitchTip)');
    return Sentry;
  } catch (err) {
    console.warn('⚠️  SENTRY_DSN/GLITCHTIP_DSN set but @sentry/node not installed:', err.message);
    return null;
  }
}

function sentryEnabled() {
  return Boolean(_sentry);
}

/** Report an exception to Sentry/GlitchTip. Returns true when it was sent. */
function captureException(err, context) {
  if (!_sentry) return false;
  try {
    _sentry.captureException(err, context ? { extra: context } : undefined);
    return true;
  } catch (_) {
    return false;
  }
}

module.exports = { initSentry, sentryEnabled, captureException };
