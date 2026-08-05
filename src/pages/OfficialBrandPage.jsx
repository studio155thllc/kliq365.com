import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, Globe, Mail, AlertTriangle } from 'lucide-react';
import SEOEnhanced from '@/components/SEOEnhanced';
import { OFFICIAL_BRAND } from '@/constants/officialBrand';

const card = {
  background: 'rgba(20,20,31,0.85)',
  border: '1px solid rgba(255,255,255,0.1)',
};

export default function OfficialBrandPage() {
  return (
    <div className="min-h-screen" style={{ background: '#0a0a0f', color: '#e5e7eb' }}>
      <SEOEnhanced
        title="Official KLIQ365 — Verify the Real Site | kliq365.com"
        description="Confirm you are on the official KLIQ365 website. Only kliq365.com is authorized. Report phishing and impersonation to security@kliq365.com."
        keywords="KLIQ365 official, verify KLIQ365, phishing report, kliq365.com"
        breadcrumbItems={[
          { name: 'Home', path: '/' },
          { name: 'Official', path: '/official' },
        ]}
      />
      <div className="max-w-2xl mx-auto px-5 py-10">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-sm text-indigo-300 hover:text-indigo-200 mb-8"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </Link>

        <div className="flex items-center gap-3 mb-3">
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }}
          >
            <ShieldCheck className="w-7 h-7 text-white" />
          </div>
          <h1 className="text-3xl font-bold text-white">Official KLIQ365</h1>
        </div>
        <p className="text-gray-400 mb-8 leading-relaxed">
          Use this page to confirm you are on the real KLIQ365 product. Any other domain, app store
          listing, or site that claims to be KLIQ365 without matching these details is unauthorized.
        </p>

        <section className="rounded-2xl p-6 mb-4" style={card}>
          <h2 className="font-semibold text-white flex items-center gap-2 mb-3">
            <Globe className="w-5 h-5 text-indigo-400" /> Official website
          </h2>
          <ul className="space-y-2 text-sm">
            <li>
              <span className="text-gray-400">URL:</span>{' '}
              <a className="text-indigo-300 underline" href={OFFICIAL_BRAND.officialUrl}>
                {OFFICIAL_BRAND.officialUrl}
              </a>
            </li>
            <li>
              <span className="text-gray-400">Hosts:</span>{' '}
              <code className="text-emerald-300">{OFFICIAL_BRAND.officialHosts.join(', ')}</code>
            </li>
            <li>
              <span className="text-gray-400">Machine-readable:</span>{' '}
              <a
                className="text-indigo-300 underline"
                href="/.well-known/kliq365-brand.json"
              >
                /.well-known/kliq365-brand.json
              </a>
            </li>
          </ul>
        </section>

        <section className="rounded-2xl p-6 mb-4" style={card}>
          <h2 className="font-semibold text-white flex items-center gap-2 mb-3">
            <Mail className="w-5 h-5 text-indigo-400" /> Report an imposter
          </h2>
          <p className="text-sm text-gray-400 mb-3">
            Found a fake KLIQ365 site, app, or social account? Email the URL and screenshots to:
          </p>
          <a
            href={`mailto:${OFFICIAL_BRAND.reportEmail}?subject=${encodeURIComponent('KLIQ365 impersonation report')}`}
            className="inline-flex text-sm font-semibold text-indigo-300 underline"
          >
            {OFFICIAL_BRAND.reportEmail}
          </a>
          <p className="text-xs text-gray-500 mt-3">
            Security policy:{' '}
            <a className="underline" href="/.well-known/security.txt">
              /.well-known/security.txt
            </a>
          </p>
        </section>

        <section
          className="rounded-2xl p-6"
          style={{ ...card, borderColor: 'rgba(251,191,36,0.35)' }}
        >
          <h2 className="font-semibold text-white flex items-center gap-2 mb-3">
            <AlertTriangle className="w-5 h-5 text-amber-400" /> How to stay safe
          </h2>
          <ul className="text-sm text-gray-300 space-y-2 list-disc pl-5">
            <li>Only sign in at <strong>https://kliq365.com</strong> (check the address bar).</li>
            <li>Do not enter your password on lookalike domains (e.g. extra letters or different TLD).</li>
            <li>Bookmark the official URL and open KLIQ365 from that bookmark.</li>
            <li>We never ask for your password by email or DM.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}
