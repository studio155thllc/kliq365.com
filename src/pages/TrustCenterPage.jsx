import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck, FileText, Lock, Activity } from 'lucide-react';
import SEOEnhanced from '@/components/SEOEnhanced';
import { getApiBaseUrl } from '@/api/standaloneClient';
import { OFFICIAL_BRAND } from '@/constants/officialBrand';

const card = {
  background: 'rgba(20,20,31,0.9)',
  border: '1px solid rgba(255,255,255,0.1)',
};

export default function TrustCenterPage() {
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    const base = getApiBaseUrl() || '/api';
    fetch(`${base}/compliance/summary`)
      .then((r) => r.json())
      .then((d) => setSummary(d))
      .catch(() => setSummary(null));
  }, []);

  return (
    <div className="min-h-screen" style={{ background: '#0a0a0f', color: '#e5e7eb' }}>
      <SEOEnhanced
        title="Trust Center — Security & Compliance | KLIQ365"
        description="KLIQ365 Trust Center: security practices, policy links, and SOC 2 / ISO 27001 / HIPAA readiness automation (KliqTrust)."
        keywords="KLIQ365 trust center, SOC 2, ISO 27001, HIPAA readiness, security"
      />
      <div className="max-w-3xl mx-auto px-5 py-10">
        <Link to="/" className="inline-flex items-center gap-2 text-sm text-indigo-300 mb-8">
          <ArrowLeft className="w-4 h-4" /> Home
        </Link>

        <div className="flex items-center gap-3 mb-2">
          <div
            className="w-12 h-12 rounded-2xl flex items-center justify-center"
            style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
          >
            <ShieldCheck className="w-7 h-7 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-white">Trust Center</h1>
            <p className="text-sm text-gray-400">KliqTrust · continuous security readiness</p>
          </div>
        </div>
        <p className="text-gray-400 text-sm leading-relaxed mb-8 max-w-2xl">
          This page summarizes KLIQ365 security posture and policy documents. Automated control
          scoring supports SOC 2, ISO 27001, and HIPAA Security Rule <em>readiness</em> — it is not
          a formal certification or attestation.
        </p>

        <section className="grid sm:grid-cols-3 gap-3 mb-8">
          {(summary?.frameworks || [
            { id: 'soc2', name: 'SOC 2', readinessPercent: null },
            { id: 'iso27001', name: 'ISO 27001', readinessPercent: null },
            { id: 'hipaa', name: 'HIPAA', readinessPercent: null },
          ]).map((f) => (
            <div key={f.id} className="rounded-2xl p-4" style={card}>
              <div className="text-xs text-gray-500 mb-1">{f.name}</div>
              <div className="text-2xl font-bold text-white">
                {typeof f.readinessPercent === 'number' ? `${f.readinessPercent}%` : '—'}
              </div>
              <div className="text-xs text-gray-500 mt-1">automated control pass rate</div>
            </div>
          ))}
        </section>

        {summary?.disclaimer && (
          <p className="text-xs text-amber-200/80 mb-8 rounded-xl p-3" style={{ background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.25)' }}>
            {summary.disclaimer}
          </p>
        )}

        <section className="rounded-2xl p-6 mb-4" style={card}>
          <h2 className="font-semibold text-white flex items-center gap-2 mb-4">
            <FileText className="w-5 h-5 text-indigo-400" /> Policies
          </h2>
          <ul className="grid sm:grid-cols-2 gap-2 text-sm">
            {[
              ['/privacy', 'Privacy Policy'],
              ['/terms', 'Terms of Service'],
              ['/cookies', 'Cookies'],
              ['/consumer-health-privacy', 'Consumer Health Privacy'],
              ['/community', 'Community Standards'],
              ['/law-enforcement', 'Law Enforcement'],
              ['/accessibility', 'Accessibility'],
              ['/official', 'Official brand verify'],
            ].map(([to, label]) => (
              <li key={to}>
                <Link className="text-indigo-300 hover:underline" to={to}>
                  {label}
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl p-6 mb-4" style={card}>
          <h2 className="font-semibold text-white flex items-center gap-2 mb-3">
            <Lock className="w-5 h-5 text-indigo-400" /> Security contact
          </h2>
          <p className="text-sm text-gray-400 mb-2">
            Report vulnerabilities or impersonation to{' '}
            <a className="text-indigo-300 underline" href={`mailto:${OFFICIAL_BRAND.reportEmail}`}>
              {OFFICIAL_BRAND.reportEmail}
            </a>
            .
          </p>
          <a className="text-sm text-indigo-300 underline" href="/.well-known/security.txt">
            /.well-known/security.txt
          </a>
        </section>

        <section className="rounded-2xl p-6" style={card}>
          <h2 className="font-semibold text-white flex items-center gap-2 mb-3">
            <Activity className="w-5 h-5 text-indigo-400" /> For admins
          </h2>
          <p className="text-sm text-gray-400 mb-3">
            Run the full KliqTrust control scan (automated + manual checklist) in the Security Center.
          </p>
          <Link
            to="/admin/security"
            className="inline-flex text-sm font-semibold px-4 py-2 rounded-xl text-white"
            style={{ background: 'linear-gradient(135deg,#6366f1,#8b5cf6)' }}
          >
            Open Security Center
          </Link>
        </section>
      </div>
    </div>
  );
}
