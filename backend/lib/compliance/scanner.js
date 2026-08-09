/**
 * Automated compliance evidence scanner (Vanta-like continuous checks).
 */
const fs = require('fs');
const path = require('path');
const { CONTROLS, FRAMEWORKS } = require('./catalog');

const DEFAULT_JWT = 'your-secret-key-change-this-in-production';
const ROOT = path.join(__dirname, '..', '..', '..');

function result(status, summary, evidence = {}) {
  return { status, summary, evidence, checkedAt: new Date().toISOString() };
}

async function fetchHead(url, timeoutMs = 8000) {
  const controller = new AbortController();
  const t = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { method: 'GET', redirect: 'follow', signal: controller.signal });
    const headers = {};
    res.headers.forEach((v, k) => {
      headers[k.toLowerCase()] = v;
    });
    const text = await res.text().catch(() => '');
    return { ok: res.ok, status: res.status, headers, text: text.slice(0, 4000) };
  } catch (err) {
    return { ok: false, status: 0, headers: {}, text: '', error: err?.message || String(err) };
  } finally {
    clearTimeout(t);
  }
}

function fileExists(...parts) {
  try {
    return fs.existsSync(path.join(ROOT, ...parts));
  } catch {
    return false;
  }
}

function readFileSafe(...parts) {
  try {
    return fs.readFileSync(path.join(ROOT, ...parts), 'utf8');
  } catch {
    return '';
  }
}

/**
 * @param {{ origin?: string }} opts
 */
async function runAutomatedChecks(opts = {}) {
  const origin = (opts.origin || process.env.COMPLIANCE_SCAN_ORIGIN || process.env.FRONTEND_URL || 'https://kliq365.com')
    .trim()
    .replace(/\/$/, '');

  const home = await fetchHead(`${origin}/`);
  const securityTxt = await fetchHead(`${origin}/.well-known/security.txt`);
  const brandJson = await fetchHead(`${origin}/.well-known/kliq365-brand.json`);
  // Prefer API origin for health/metrics when on split deploy
  const apiBase = (process.env.KLIQ365_BACKEND_URL || process.env.VITE_API_URL || '')
    .replace(/\/$/, '')
    .replace(/\/api$/, '');
  const healthUrl = apiBase ? `${apiBase}/api/health` : `${origin}/api/health`;
  const metricsUrl = apiBase ? `${apiBase}/api/metrics` : `${origin}/api/metrics`;
  const healthRes = await fetchHead(healthUrl);
  const metricsRes = await fetchHead(metricsUrl);

  const privacy = await fetchHead(`${origin}/privacy`);
  const terms = await fetchHead(`${origin}/terms`);
  const cookies = await fetchHead(`${origin}/cookies`);
  const healthPol = await fetchHead(`${origin}/consumer-health-privacy`);
  const le = await fetchHead(`${origin}/law-enforcement`);

  const hsts = home.headers['strict-transport-security'] || '';
  const csp = home.headers['content-security-policy'] || '';
  const xfo = home.headers['x-frame-options'] || '';
  const xcto = home.headers['x-content-type-options'] || '';

  const jwt = process.env.JWT_SECRET || '';
  const jwtOk = Boolean(jwt && jwt !== DEFAULT_JWT && jwt.length >= 24);

  const serverSrc = readFileSafe('backend', 'server.js');
  const usesBcrypt = /bcrypt/i.test(serverSrc) || fileExists('backend', 'server.js');
  const rateLimitsFile = readFileSafe('backend', 'lib', 'rateLimits.js');
  const hasRateLimits = /createLimiters|rateLimit/i.test(rateLimitsFile) || /apiLimiter/.test(serverSrc);

  const mongoOk = Boolean(process.env.MONGODB_URI && String(process.env.MONGODB_URI).trim());
  const redisOk = Boolean(process.env.REDIS_URL && String(process.env.REDIS_URL).trim());

  /** @type {Record<string, ReturnType<typeof result>>} */
  const checks = {};

  checks.https_hsts = (() => {
    const httpsOk = origin.startsWith('https://') || home.status > 0;
    const hstsOk = /max-age=\d+/i.test(hsts);
    if (httpsOk && hstsOk) return result('pass', 'HTTPS origin with HSTS header present.', { hsts, origin });
    if (httpsOk) return result('warn', 'Site reachable but HSTS missing or weak.', { hsts, origin });
    return result('fail', 'Could not verify HTTPS/HSTS.', { error: home.error, origin });
  })();

  checks.security_headers = (() => {
    const missing = [];
    if (!csp) missing.push('Content-Security-Policy');
    if (!xfo && !/frame-ancestors/i.test(csp)) missing.push('X-Frame-Options / CSP frame-ancestors');
    if (!xcto) missing.push('X-Content-Type-Options');
    if (!missing.length) return result('pass', 'Core security headers present.', { csp: Boolean(csp), xfo, xcto });
    if (csp || xfo) return result('warn', `Partial headers; missing: ${missing.join(', ')}`, { missing });
    return result('fail', `Missing security headers: ${missing.join(', ')}`, { missing });
  })();

  checks.jwt_secret = jwtOk
    ? result('pass', 'JWT_SECRET is set and not the default.', { length: jwt.length })
    : result('fail', 'JWT_SECRET missing, default, or too short (<24).', {});

  checks.password_hashing = /bcrypt/i.test(serverSrc)
    ? result('pass', 'bcrypt referenced in backend auth path.', {})
    : result('warn', 'Could not confirm bcrypt usage in server.js.', {});

  checks.rate_limits = hasRateLimits
    ? result(redisOk ? 'pass' : 'warn', redisOk ? 'Rate limits configured with Redis URL.' : 'Rate limits present (in-memory without REDIS_URL).', {
        redis: redisOk,
      })
    : result('fail', 'Rate limiting module not detected.', {});

  checks.mongo_configured = mongoOk
    ? result('pass', 'MONGODB_URI configured.', {})
    : result('warn', 'MONGODB_URI not set — data may be ephemeral.', {});

  checks.security_txt =
    securityTxt.ok && /Contact:/i.test(securityTxt.text)
      ? result('pass', 'security.txt published with Contact.', { url: `${origin}/.well-known/security.txt` })
      : result('fail', 'security.txt missing or incomplete.', { status: securityTxt.status });

  checks.brand_signals = (() => {
    const brandOk = brandJson.ok && /officialHosts|kliq365\.com/i.test(brandJson.text);
    const officialPage = fileExists('src', 'pages', 'OfficialBrandPage.jsx');
    if (brandOk && officialPage) return result('pass', 'Brand JSON + OfficialBrandPage present.', {});
    if (brandOk || officialPage) return result('warn', 'Partial brand anti-impersonation signals.', { brandOk, officialPage });
    return result('fail', 'Brand signals missing.', {});
  })();

  checks.health_endpoint = healthRes.ok
    ? result('pass', `Health OK at ${healthUrl}.`, { status: healthRes.status })
    : result('warn', `Health probe failed at ${healthUrl}.`, { status: healthRes.status, error: healthRes.error });

  checks.metrics_endpoint = metricsRes.ok
    ? result('pass', `Metrics available at ${metricsUrl}.`, { status: metricsRes.status })
    : result('warn', `Metrics endpoint not reachable (may be API-only).`, { status: metricsRes.status });

  checks.policy_privacy = privacy.ok
    ? result('pass', 'Privacy policy route reachable.', { url: `${origin}/privacy` })
    : result('fail', 'Privacy policy not reachable.', { status: privacy.status });

  checks.policy_terms = terms.ok
    ? result('pass', 'Terms route reachable.', { url: `${origin}/terms` })
    : result('fail', 'Terms not reachable.', { status: terms.status });

  checks.policy_cookies = cookies.ok
    ? result('pass', 'Cookies policy reachable.', { url: `${origin}/cookies` })
    : result('warn', 'Cookies policy not reachable.', { status: cookies.status });

  checks.policy_health = healthPol.ok
    ? result('pass', 'Consumer health privacy notice reachable.', {})
    : result('warn', 'Consumer health privacy page not reachable.', { status: healthPol.status });

  checks.policy_le = le.ok
    ? result('pass', 'Law enforcement guidelines reachable.', {})
    : result('warn', 'Law enforcement page not reachable.', { status: le.status });

  // Manual controls always require human evidence
  for (const c of CONTROLS) {
    if (c.type === 'manual') {
      checks[c.checkId] = result('manual', 'Requires documented evidence (upload / attestation).', {
        controlId: c.id,
      });
    }
  }

  return { origin, checks, scannedAt: new Date().toISOString() };
}

function scoreFramework(frameworkId, checks) {
  const controls = CONTROLS.filter((c) => c.frameworks.includes(frameworkId));
  let pass = 0;
  let fail = 0;
  let warn = 0;
  let manual = 0;
  const rows = controls.map((c) => {
    const r = checks[c.checkId] || result('unknown', 'No check result');
    if (r.status === 'pass') pass += 1;
    else if (r.status === 'fail') fail += 1;
    else if (r.status === 'warn') warn += 1;
    else if (r.status === 'manual') manual += 1;
    return { ...c, result: r };
  });
  const automated = controls.filter((c) => c.type === 'automated');
  const autoPass = automated.filter((c) => checks[c.checkId]?.status === 'pass').length;
  const readiness =
    automated.length === 0 ? 0 : Math.round((autoPass / automated.length) * 100);
  return {
    framework: FRAMEWORKS[frameworkId],
    readinessPercent: readiness,
    counts: { pass, fail, warn, manual, total: controls.length },
    controls: rows,
  };
}

async function runComplianceScan(opts = {}) {
  const { origin, checks, scannedAt } = await runAutomatedChecks(opts);
  const frameworks = ['soc2', 'iso27001', 'hipaa'].map((id) => scoreFramework(id, checks));
  return {
    ok: true,
    product: 'KliqTrust',
    disclaimer:
      'Automated readiness only — not a SOC 2 / ISO 27001 / HIPAA certification. Engage an auditor and counsel for formal attestation.',
    scannedAt,
    origin,
    frameworks,
    checks,
    vendors: [
      { name: 'Vercel', role: 'Edge hosting / CDN / Blob', frameworks: ['soc2', 'iso27001'] },
      { name: 'MongoDB Atlas', role: 'Primary datastore', frameworks: ['soc2', 'iso27001', 'hipaa'] },
      { name: 'Redis / Upstash', role: 'Cache & rate limits', frameworks: ['soc2', 'iso27001'] },
      { name: 'Railway (or API host)', role: 'API compute', frameworks: ['soc2', 'iso27001'] },
      { name: 'Agora', role: 'Realtime A/V', frameworks: ['soc2', 'iso27001'] },
    ],
  };
}

module.exports = { runComplianceScan, CONTROLS, FRAMEWORKS };
