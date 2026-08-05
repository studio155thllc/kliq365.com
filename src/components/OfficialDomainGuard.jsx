import { useEffect, useState } from 'react';
import { ShieldAlert, ExternalLink } from 'lucide-react';
import { isAllowedAppHost, OFFICIAL_BRAND } from '@/constants/officialBrand';

/**
 * Blocks the SPA on non-official hosts so cloned / typosquat frontends
 * cannot silently impersonate KLIQ365. Localhost + Vercel previews allowed.
 */
export default function OfficialDomainGuard({ children }) {
  const [blocked, setBlocked] = useState(false);
  const [host, setHost] = useState('');

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const h = window.location.hostname || '';
    setHost(h);
    setBlocked(!isAllowedAppHost(h));
  }, []);

  if (!blocked) return children;

  return (
    <div
      className="min-h-screen flex items-center justify-center px-6"
      style={{ background: '#0a0a0f', color: '#f3f4f6' }}
      role="alertdialog"
      aria-labelledby="imposter-title"
      aria-describedby="imposter-desc"
    >
      <div
        className="max-w-lg w-full rounded-3xl p-8 border"
        style={{
          background: 'rgba(20,20,31,0.95)',
          borderColor: 'rgba(239,68,68,0.45)',
          boxShadow: '0 0 0 1px rgba(239,68,68,0.15)',
        }}
      >
        <div className="flex items-center gap-3 mb-4">
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center"
            style={{ background: 'rgba(239,68,68,0.15)' }}
          >
            <ShieldAlert className="w-7 h-7 text-red-400" aria-hidden />
          </div>
          <h1 id="imposter-title" className="text-xl font-bold">
            This is not the official KLIQ365 site
          </h1>
        </div>
        <p id="imposter-desc" className="text-sm text-gray-300 leading-relaxed mb-4">
          You opened this app on <strong className="text-white">{host || 'an unknown host'}</strong>.
          The only official website is{' '}
          <strong className="text-white">{OFFICIAL_BRAND.officialUrl}</strong>.
          Sites that copy KLIQ365 may steal your login or payment details.
        </p>
        <p className="text-sm text-gray-400 mb-6">
          Verify the brand at{' '}
          <a
            className="underline text-indigo-300"
            href={`${OFFICIAL_BRAND.officialUrl}${OFFICIAL_BRAND.verifyPath}`}
          >
            kliq365.com/official
          </a>
          . Report imposters to{' '}
          <a className="underline text-indigo-300" href={`mailto:${OFFICIAL_BRAND.reportEmail}`}>
            {OFFICIAL_BRAND.reportEmail}
          </a>
          .
        </p>
        <a
          href={OFFICIAL_BRAND.officialUrl}
          className="inline-flex items-center justify-center gap-2 w-full py-3.5 rounded-xl font-semibold text-white"
          style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
        >
          Go to official KLIQ365
          <ExternalLink className="w-4 h-4" aria-hidden />
        </a>
      </div>
    </div>
  );
}
