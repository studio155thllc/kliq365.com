import { useState } from 'react';
import { Link } from 'react-router-dom';
import SEOEnhanced from '@/components/SEOEnhanced';
import { apiClient } from '@/api/standaloneClient';

const LOGO_URL = '/kliq365_logo.png';

/**
 * Request a password-reset link for an account email.
 */
export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [done, setDone] = useState(false);
  const [devResetUrl, setDevResetUrl] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setDevResetUrl('');
    if (!email.trim()) {
      setError('Please enter your email.');
      return;
    }
    setLoading(true);
    try {
      const data = await apiClient.auth.forgotPassword({ email: email.trim().toLowerCase() });
      setDone(true);
      if (data?.resetUrl) setDevResetUrl(data.resetUrl);
    } catch (err) {
      setError(err?.data?.message || err?.message || 'Could not start password reset.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0a0a0f] text-gray-900 dark:text-white font-[Outfit,sans-serif] flex flex-col">
      <SEOEnhanced
        title="Forgot password"
        description="Reset your KLIQ365 account password securely."
      />
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-20%] left-[20%] w-[600px] h-[600px] bg-[rgba(79,124,255,0.12)] rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[20%] w-[500px] h-[500px] bg-[rgba(139,92,246,0.1)] rounded-full blur-[120px]" />
      </div>

      <header className="relative z-10 py-4 px-6 flex items-center justify-between border-b border-gray-200 dark:border-white/10 bg-white/85 dark:bg-[rgba(10,10,15,0.85)] backdrop-blur-xl">
        <Link to="/" className="flex items-center gap-3 no-underline text-gray-900 dark:text-white">
          <img src={LOGO_URL} alt="KLIQ365" className="w-12 h-12 rounded-full object-cover shadow-lg" />
          <span className="text-xl font-extrabold">
            <span className="text-[#4f7cff]">KL</span>
            <span className="text-[#8b5cf6]">IQ</span>
            <span className="bg-gradient-to-r from-[#67e8f9] to-[#6ee7b7] bg-clip-text text-transparent">365</span>
          </span>
        </Link>
        <Link to="/login" className="text-gray-600 hover:text-gray-900 dark:text-[#9ca3af] dark:hover:text-white text-sm font-medium transition-colors no-underline">
          Back to login
        </Link>
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md bg-white/95 dark:bg-[rgba(20,20,31,0.9)] backdrop-blur-xl border border-gray-200 dark:border-white/10 rounded-3xl p-8 shadow-2xl">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Forgot password</h1>
            <p className="text-gray-600 dark:text-[#9ca3af] text-sm">
              Enter your account email and we&apos;ll start a secure reset.
            </p>
          </div>

          {done ? (
            <div className="space-y-4">
              <p className="text-sm text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 px-4 py-3 rounded-xl">
                If an account exists for that email, password reset instructions were sent.
                Check your email, or ask an admin if you need help.
              </p>
              {devResetUrl ? (
                <p className="text-xs text-gray-600 dark:text-[#9ca3af] break-all">
                  Dev reset link (email not configured yet):{' '}
                  <a href={devResetUrl} className="text-cyan-600 dark:text-[#67e8f9] underline">
                    Open reset page
                  </a>
                </p>
              ) : null}
              <Link
                to="/login"
                className="block w-full text-center py-3 px-4 rounded-xl font-semibold bg-gradient-to-r from-[#4f7cff] to-[#8b5cf6] text-white no-underline"
              >
                Return to login
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-gray-600 dark:text-[#9ca3af] mb-2">
                  Email
                </label>
                <input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full px-4 py-3 rounded-xl bg-white border border-gray-300 text-gray-900 placeholder-gray-500 dark:bg-white/5 dark:border-white/10 dark:text-white dark:placeholder-[#6b7280] focus:outline-none focus:ring-2 focus:ring-[#4f7cff] focus:border-transparent transition"
                  autoComplete="email"
                />
              </div>
              {error && (
                <p className="text-sm text-red-400 bg-red-500/10 px-4 py-2 rounded-lg">{error}</p>
              )}
              <button
                type="submit"
                disabled={loading}
                className="w-full py-3 px-4 rounded-xl font-semibold bg-gradient-to-r from-[#4f7cff] to-[#8b5cf6] text-white hover:opacity-90 active:scale-[0.98] transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Sending…' : 'Send reset link'}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
