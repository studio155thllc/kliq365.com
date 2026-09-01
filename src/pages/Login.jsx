import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Eye, EyeOff } from 'lucide-react';
import { useSyncStore } from '@/store/syncStore';
import SEOEnhanced from '@/components/SEOEnhanced';
import { PLACEHOLDER_AVATAR } from '@/data';
import { apiClient } from '@/api/standaloneClient';
import {
  getRememberLoginPreference,
  getRememberedEmail,
  setRememberedEmail,
  clearRememberedEmail,
  setRememberLoginPreference,
} from '@/lib/authToken';
import { authPathWithNext, getSafeReturnPathFromSearch } from '@/lib/safeReturnUrl';
import LoginWelcomeSplash from '@/components/LoginWelcomeSplash';

const LOGO_URL = '/kliq365_logo.png';

const mapApiUserToSync = (u) => ({
  id: u.id,
  username: u.username || u.email?.split('@')[0] || 'user',
  name: u.name || u.full_name || u.username || 'User',
  email: u.email || '',
  avatar: u.avatar || PLACEHOLDER_AVATAR,
  role: u.role || 'user',
  verified: !!u.verified,
  followers: u.followers ?? 0,
  following: u.following ?? 0,
  posts: u.posts ?? 0,
  bio: u.bio ?? '',
  location: u.location ?? '',
  website: u.website ?? '',
  coverPhoto: u.coverPhoto ?? '',
});

/**
 * Login landing page. Users enter credentials; on success, sets hasEntered and redirects
 * to a safe `next` / `returnUrl` path (same-origin only) or home.
 * Session identity always comes from the backend JWT — never from seed/localStorage restore.
 * @param {{ onLoginSuccess: () => void }} props
 */
export default function Login({ onLoginSuccess }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const returnTo = getSafeReturnPathFromSearch(searchParams) || '/';
  const [email, setEmail] = useState(() => getRememberedEmail());
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberLogin, setRememberLogin] = useState(() => getRememberLoginPreference());
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [welcomeUser, setWelcomeUser] = useState(null); // non-null while the splash is showing

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.trim()) {
      setError('Please enter your email.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }
    setLoading(true);
    try {
      const normalizedEmail = email.trim().toLowerCase();
      const replaceUser = useSyncStore.getState().replaceUser;

      const { token, user } = await apiClient.auth.login({ email: normalizedEmail, password });
      apiClient.auth.setToken(token, { remember: rememberLogin });
      setRememberLoginPreference(rememberLogin);
      if (rememberLogin) {
        setRememberedEmail(normalizedEmail);
      } else {
        clearRememberedEmail();
      }
      replaceUser(mapApiUserToSync(user));
      await useSyncStore.getState().syncFollowingFromServer?.();
      onLoginSuccess?.();
      // Show the one-shot welcome moment; navigate once it finishes (or user taps skip).
      setWelcomeUser(user);
    } catch (err) {
      if (err?.status === 401 || err?.status === 404) {
        setError('Invalid email or password.');
      } else {
        setError(err?.data?.message || err?.message || 'Unable to sign in. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0a0a0f] text-gray-900 dark:text-white font-[Outfit,sans-serif] flex flex-col">
      <SEOEnhanced
        title="Welcome back"
        description="Sign in to KLIQ365 to access your feed, messages, profile activity, creator tools, and account settings securely."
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
        <Link to="/showcase" className="text-gray-600 hover:text-gray-900 dark:text-[#9ca3af] dark:hover:text-white text-sm font-medium transition-colors no-underline">
          ← Back to showcase
        </Link>
      </header>

      <main className="relative z-10 flex-1 flex flex-col px-6 py-16">
        <div className="flex flex-1 items-center justify-center w-full">
        <div className="w-full max-w-md bg-white/95 dark:bg-[rgba(20,20,31,0.9)] backdrop-blur-xl border border-gray-200 dark:border-white/10 rounded-3xl p-8 shadow-2xl">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Welcome back</h1>
            <p className="text-gray-600 dark:text-[#9ca3af] text-sm">Sign in to continue to KLIQ365</p>
          </div>

          <h2 id="login-email-heading" className="text-base font-semibold text-gray-900 dark:text-white mb-4">
            Sign in with email
          </h2>
          <form onSubmit={handleSubmit} className="space-y-5" aria-labelledby="login-email-heading">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-gray-600 dark:text-[#9ca3af] mb-2">
                Email
              </label>
              <input
                id="email"
                name="username"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-4 py-3 rounded-xl bg-white border border-gray-300 text-gray-900 placeholder-gray-500 dark:bg-white/5 dark:border-white/10 dark:text-white dark:placeholder-[#6b7280] focus:outline-none focus:ring-2 focus:ring-[#4f7cff] focus:border-transparent transition"
                autoComplete={rememberLogin ? 'username' : 'email'}
              />
            </div>
            <div>
              <div className="flex items-center justify-between gap-3 mb-2">
                <label htmlFor="password" className="block text-sm font-medium text-gray-600 dark:text-[#9ca3af]">
                  Password
                </label>
                <Link
                  to="/forgot-password"
                  className="text-sm text-cyan-600 hover:underline dark:text-[#67e8f9] font-semibold whitespace-nowrap"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full px-4 py-3 pr-12 rounded-xl bg-white border border-gray-300 text-gray-900 placeholder-gray-500 dark:bg-white/5 dark:border-white/10 dark:text-white dark:placeholder-[#6b7280] focus:outline-none focus:ring-2 focus:ring-[#4f7cff] focus:border-transparent transition"
                  autoComplete={rememberLogin ? 'current-password' : 'off'}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-gray-500 hover:text-gray-800 dark:text-[#9ca3af] dark:hover:text-white"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" aria-hidden /> : <Eye className="w-5 h-5" aria-hidden />}
                </button>
              </div>
            </div>

            <div className="rounded-xl border border-gray-200 dark:border-white/10 bg-gray-50/80 dark:bg-white/5 px-4 py-3 space-y-2">
              <label className="flex items-start gap-3 cursor-pointer select-none">
                <input
                  id="remember-login"
                  type="checkbox"
                  checked={rememberLogin}
                  onChange={(e) => setRememberLogin(e.target.checked)}
                  className="mt-1 h-4 w-4 rounded border-gray-300 text-[#4f7cff] focus:ring-[#4f7cff]"
                />
                <span className="text-sm text-gray-800 dark:text-gray-200">
                  <span className="font-semibold">Remember my login on this device</span>
                  <span className="block mt-1 text-gray-600 dark:text-[#9ca3af] font-normal leading-snug">
                    Stay signed in and save your email for next time. Uncheck for a one-session sign-in
                    (you’ll need your password again after closing the browser).
                  </span>
                </span>
              </label>
              <p className="text-xs text-gray-500 dark:text-[#6b7280] pl-7">
                KLIQ365 never stores your password. Your browser may still offer to save it securely when
                this option is on.
              </p>
            </div>

            {error && (
              <p className="text-sm text-red-400 bg-red-500/10 px-4 py-2 rounded-lg">{error}</p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl font-semibold bg-gradient-to-r from-[#4f7cff] to-[#8b5cf6] text-white hover:opacity-90 active:scale-[0.98] transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Signing in…' : 'Log in'}
            </button>
          </form>

          <p className="mt-4 text-center text-sm">
            <Link
              to="/forgot-password"
              className="inline-flex items-center justify-center gap-1 text-cyan-600 hover:underline dark:text-[#67e8f9] font-semibold no-underline hover:opacity-90"
            >
              Need a reset link emailed? Forgot password
            </Link>
          </p>

          <p className="mt-4 text-center text-sm text-gray-600 dark:text-[#9ca3af]">
            Don&apos;t have an account?{' '}
            <Link to={authPathWithNext(returnTo, 'register')} className="text-cyan-600 hover:underline dark:text-[#67e8f9] font-medium">
              Get Started
            </Link>
          </p>
        </div>
        </div>

        <section
          className="w-full max-w-2xl mx-auto mt-12 pb-8 text-gray-600 dark:text-[#9ca3af] text-sm leading-relaxed space-y-4 border-t border-gray-200 dark:border-white/10 pt-10"
          aria-labelledby="login-about-heading"
        >
          <h2 id="login-about-heading" className="text-base font-semibold text-gray-800 dark:text-gray-300">
            About signing in
          </h2>
          <p>
            KLIQ365 is an all-in-one social experience: your feed, profile, messaging, short-form video, live
            streaming, discovery, and optional areas such as games, marketplace, and jobs—depending on what we
            ship in your region. Logging in links this browser or device to your existing account so your
            connections, drafts, notifications, and settings stay consistent.
          </p>
          <p>
            Use the email and password you chose at registration. For security, we never show your password in
            plain text, and you should use a unique password you do not reuse on other sites.
          </p>
          <p>
            After you sign in, you can adjust privacy, notifications, and ad preferences in Settings; review
            our <Link to="/privacy" className="text-cyan-600 hover:underline dark:text-[#67e8f9]">Privacy Policy</Link>,{' '}
            <Link to="/terms" className="text-cyan-600 hover:underline dark:text-[#67e8f9]">Terms</Link>, and{' '}
            <Link to="/help" className="text-cyan-600 hover:underline dark:text-[#67e8f9]">Help Center</Link> anytime. New here?{' '}
            <Link to="/register" className="text-cyan-600 hover:underline dark:text-[#67e8f9] font-medium">Create an account</Link>{' '}
            or visit the <Link to="/showcase" className="text-cyan-600 hover:underline dark:text-[#67e8f9]">showcase</Link> to learn
            what the platform offers before you commit.
          </p>
          <p>
            Trouble signing in? Double-check caps lock, use{' '}
            <Link to="/forgot-password" className="text-cyan-600 hover:underline dark:text-[#67e8f9]">Forgot password</Link>{' '}
            to reset securely, and ensure you are on the official KLIQ365 site. Report suspicious login alerts through Help so we can
            keep the community safe.
          </p>
        </section>
      </main>
      {welcomeUser && (
        <LoginWelcomeSplash
          name={welcomeUser.name || welcomeUser.username}
          onDone={() => navigate(returnTo, { replace: true })}
        />
      )}
    </div>
  );
}
