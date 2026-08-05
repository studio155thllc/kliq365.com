/**
 * Canonical KLIQ365 brand identity — used for anti-impersonation checks,
 * /.well-known brand file, and the public /official page.
 */
export const OFFICIAL_BRAND = {
  name: 'KLIQ365',
  legalName: 'KLIQ365',
  officialUrl: 'https://kliq365.com',
  officialHosts: ['kliq365.com', 'www.kliq365.com'],
  reportEmail: 'security@kliq365.com',
  privacyEmail: 'privacy@kliq365.com',
  verifyPath: '/official',
};

/** Hosts allowed to run the SPA without phishing interstitial. */
export function isAllowedAppHost(hostname) {
  if (!hostname || typeof hostname !== 'string') return false;
  const h = hostname.toLowerCase().replace(/\.$/, '');
  if (OFFICIAL_BRAND.officialHosts.includes(h)) return true;
  if (h === 'localhost' || h === '127.0.0.1' || h === '[::1]') return true;
  // Vercel preview / branch deploys
  if (h.endsWith('.vercel.app')) return true;
  // Explicit allow-list via env (comma-separated hosts)
  const extra = (import.meta.env?.VITE_ALLOWED_HOSTS || '')
    .split(',')
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
  if (extra.includes(h)) return true;
  if (import.meta.env?.DEV === true) return true;
  return false;
}

export function getOfficialBrandJson() {
  return {
    name: OFFICIAL_BRAND.name,
    legalName: OFFICIAL_BRAND.legalName,
    officialUrl: OFFICIAL_BRAND.officialUrl,
    officialHosts: OFFICIAL_BRAND.officialHosts,
    verifyUrl: `${OFFICIAL_BRAND.officialUrl}${OFFICIAL_BRAND.verifyPath}`,
    reportPhishing: `mailto:${OFFICIAL_BRAND.reportEmail}`,
    privacy: `mailto:${OFFICIAL_BRAND.privacyEmail}`,
    securityTxt: `${OFFICIAL_BRAND.officialUrl}/.well-known/security.txt`,
  };
}

/** JSON-LD Organization — always points at the real domain (never the clone host). */
export function getOrganizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: OFFICIAL_BRAND.name,
    url: OFFICIAL_BRAND.officialUrl,
    logo: `${OFFICIAL_BRAND.officialUrl}/kliq365_logo.png`,
    email: OFFICIAL_BRAND.privacyEmail,
    sameAs: [OFFICIAL_BRAND.officialUrl],
    contactPoint: [
      {
        '@type': 'ContactPoint',
        contactType: 'security',
        email: OFFICIAL_BRAND.reportEmail,
        url: `${OFFICIAL_BRAND.officialUrl}${OFFICIAL_BRAND.verifyPath}`,
      },
    ],
  };
}
