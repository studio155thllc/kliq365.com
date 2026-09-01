import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft, Shield, RefreshCw, CheckCircle2, XCircle, AlertTriangle, CircleDot,
} from 'lucide-react';
import { useSyncStore } from '@/store/syncStore';
import { seedUsers } from '@/data/seedUsers';
import { apiClient, getApiBaseUrl } from '@/api/standaloneClient';
import SEOEnhanced from '@/components/SEOEnhanced';
import { evaluatePasswordStrength } from '@/lib/passwordStrength';
import { getAuthToken } from '@/lib/authToken';

const STATUS_UI = {
  pass: { icon: CheckCircle2, color: 'text-emerald-400', label: 'Pass' },
  fail: { icon: XCircle, color: 'text-red-400', label: 'Fail' },
  warn: { icon: AlertTriangle, color: 'text-amber-400', label: 'Warn' },
  manual: { icon: CircleDot, color: 'text-sky-400', label: 'Manual' },
  unknown: { icon: CircleDot, color: 'text-gray-500', label: 'Unknown' },
};

export default function AdminSecurityCenter() {
  const user = useSyncStore((s) => s.user);
  const isAdmin =
    user?.role === 'admin' ||
    seedUsers.some((u) => u.username === user?.username && u.role === 'admin');

  const [report, setReport] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [framework, setFramework] = useState('soc2');

  const [resetEmail, setResetEmail] = useState('');
  const [resetUsername, setResetUsername] = useState('');
  const [resetPassword, setResetPassword] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const [resetMsg, setResetMsg] = useState('');
  const [resetErr, setResetErr] = useState('');

  const runScan = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const base = getApiBaseUrl() || '/api';
      const headers = { 'Content-Type': 'application/json' };
      try {
        const token = getAuthToken();
        if (token) headers.Authorization = `Bearer ${token}`;
      } catch (_) {
        /* ignore */
      }
      const res = await fetch(`${base}/compliance/scan?origin=${encodeURIComponent('https://kliq365.com')}`, {
        headers,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data.message || `Scan failed (${res.status})`);
      }
      setReport(data);
    } catch (e) {
      setError(e?.message || 'Scan failed');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (isAdmin) runScan();
  }, [isAdmin, runScan]);

  const handleAdminResetPassword = async (e) => {
    e.preventDefault();
    setResetMsg('');
    setResetErr('');
    if (!resetEmail.trim() && !resetUsername.trim()) {
      setResetErr('Enter the user’s email or username.');
      return;
    }
    const strength = evaluatePasswordStrength(resetPassword);
    if (!strength.ok) {
      setResetErr(strength.message || 'Choose a stronger password.');
      return;
    }
    setResetBusy(true);
    try {
      const data = await apiClient.auth.adminResetPassword({
        email: resetEmail.trim() || undefined,
        username: resetUsername.trim() || undefined,
        password: resetPassword,
      });
      setResetMsg(`Password updated for ${data?.user?.username || data?.user?.email || 'user'}.`);
      setResetPassword('');
    } catch (err) {
      setResetErr(err?.data?.message || err?.message || 'Reset failed.');
    } finally {
      setResetBusy(false);
    }
  };

  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#0a0a0f] text-white p-6">
        <div className="text-center">
          <p className="mb-4 text-gray-400">Admin access required for KliqTrust Security Center.</p>
          <Link to="/trust" className="text-indigo-400 underline">View public Trust Center</Link>
        </div>
      </div>
    );
  }

  const active = report?.frameworks?.find((f) => f.framework.id === framework);

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-gray-100">
      <SEOEnhanced title="Security Center · KliqTrust | KLIQ365" description="Admin compliance automation for SOC 2, ISO 27001, and HIPAA readiness." />
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
          <div>
            <Link to="/" className="inline-flex items-center gap-2 text-sm text-indigo-300 mb-3">
              <ArrowLeft className="w-4 h-4" /> Back
            </Link>
            <h1 className="text-2xl font-bold flex items-center gap-2 text-white">
              <Shield className="w-7 h-7 text-indigo-400" /> KliqTrust Security Center
            </h1>
            <p className="text-sm text-gray-400 mt-1">
              Vanta-style continuous control monitoring · not a formal audit opinion
            </p>
          </div>
          <button
            type="button"
            onClick={runScan}
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-sm font-semibold"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            {loading ? 'Scanning…' : 'Run scan'}
          </button>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200">
            {error}
          </div>
        )}

        <section className="mb-8 rounded-2xl border border-white/10 bg-white/[0.03] p-5">
          <h2 className="text-lg font-semibold text-white mb-1">Admin password reset</h2>
          <p className="text-xs text-gray-400 mb-4">
            Set a new password for a locked-out user. Passwords are stored as bcrypt hashes only — never plaintext.
          </p>
          <form onSubmit={handleAdminResetPassword} className="grid sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="admin-reset-email" className="block text-xs text-gray-400 mb-1">Email</label>
              <input
                id="admin-reset-email"
                type="email"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="user@example.com"
                className="w-full px-3 py-2.5 rounded-xl bg-black/30 border border-white/10 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div>
              <label htmlFor="admin-reset-username" className="block text-xs text-gray-400 mb-1">Username (optional)</label>
              <input
                id="admin-reset-username"
                type="text"
                value={resetUsername}
                onChange={(e) => setResetUsername(e.target.value)}
                placeholder="username"
                className="w-full px-3 py-2.5 rounded-xl bg-black/30 border border-white/10 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="admin-reset-password" className="block text-xs text-gray-400 mb-1">New password</label>
              <input
                id="admin-reset-password"
                type="text"
                value={resetPassword}
                onChange={(e) => setResetPassword(e.target.value)}
                placeholder="Strong temporary password"
                className="w-full px-3 py-2.5 rounded-xl bg-black/30 border border-white/10 text-sm text-white placeholder:text-gray-600 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                autoComplete="off"
              />
            </div>
            {resetErr && (
              <p className="sm:col-span-2 text-sm text-red-300">{resetErr}</p>
            )}
            {resetMsg && (
              <p className="sm:col-span-2 text-sm text-emerald-300">{resetMsg}</p>
            )}
            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={resetBusy}
                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-sm font-semibold"
              >
                {resetBusy ? 'Updating…' : 'Reset user password'}
              </button>
            </div>
          </form>
        </section>

        {report?.disclaimer && (
          <p className="mb-6 text-xs text-amber-200/90 rounded-xl border border-amber-500/25 bg-amber-500/10 px-4 py-3">
            {report.disclaimer}
          </p>
        )}

        <div className="grid sm:grid-cols-3 gap-3 mb-6">
          {(report?.frameworks || []).map((f) => (
            <button
              key={f.framework.id}
              type="button"
              onClick={() => setFramework(f.framework.id)}
              className={`text-left rounded-2xl p-4 border transition ${
                framework === f.framework.id
                  ? 'border-indigo-500 bg-indigo-500/10'
                  : 'border-white/10 bg-white/5 hover:border-white/20'
              }`}
            >
              <div className="text-xs text-gray-400">{f.framework.name}</div>
              <div className="text-3xl font-bold text-white mt-1">{f.readinessPercent}%</div>
              <div className="text-xs text-gray-500 mt-1">
                {f.counts.pass} pass · {f.counts.warn} warn · {f.counts.fail} fail · {f.counts.manual} manual
              </div>
            </button>
          ))}
        </div>

        {active && (
          <>
            <p className="text-sm text-gray-400 mb-4">{active.framework.description}</p>
            <div className="space-y-2 mb-10">
              {active.controls.map((c) => {
                const st = STATUS_UI[c.result?.status] || STATUS_UI.unknown;
                const Icon = st.icon;
                return (
                  <div
                    key={c.id}
                    className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-3 flex gap-3"
                  >
                    <Icon className={`w-5 h-5 shrink-0 mt-0.5 ${st.color}`} />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                        <span className="text-xs font-mono text-gray-500">{c.id}</span>
                        <span className="font-semibold text-white text-sm">{c.title}</span>
                        <span className={`text-xs ${st.color}`}>{st.label}</span>
                      </div>
                      <p className="text-xs text-gray-400 mt-1">{c.description}</p>
                      <p className="text-xs text-gray-500 mt-1">{c.result?.summary}</p>
                      {c.refs?.[framework] && (
                        <p className="text-[11px] text-indigo-300/80 mt-1">Ref: {c.refs[framework]}</p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}

        {report?.vendors && (
          <section className="mb-8">
            <h2 className="font-semibold text-white mb-3">Vendor inventory (seed)</h2>
            <div className="overflow-x-auto rounded-xl border border-white/10">
              <table className="w-full text-sm">
                <thead className="bg-white/5 text-gray-400 text-left">
                  <tr>
                    <th className="px-3 py-2">Vendor</th>
                    <th className="px-3 py-2">Role</th>
                  </tr>
                </thead>
                <tbody>
                  {report.vendors.map((v) => (
                    <tr key={v.name} className="border-t border-white/5">
                      <td className="px-3 py-2 text-white">{v.name}</td>
                      <td className="px-3 py-2 text-gray-400">{v.role}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}

        <p className="text-xs text-gray-500">
          Last scan: {report?.scannedAt ? new Date(report.scannedAt).toLocaleString() : '—'} ·{' '}
          <Link to="/trust" className="text-indigo-400 underline">Public Trust Center</Link>
        </p>
      </div>
    </div>
  );
}
