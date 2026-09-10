/**
 * Optional Sentry — enable with SENTRY_DSN. No-op when unset or package missing.
 */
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
    console.log('✅ Sentry initialized');
    return Sentry;
  } catch (err) {
    console.warn('⚠️  SENTRY_DSN set but @sentry/node not installed:', err.message);
    return null;
  }
}

module.exports = { initSentry };
