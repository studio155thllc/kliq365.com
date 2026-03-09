import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSyncStore } from '@/store/syncStore';
import { PLACEHOLDER_AVATAR } from '@/data';
import { apiClient } from '@/api/standaloneClient';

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

/** Restore account from persisted localStorage (legacy users on same device) */
function RestoreFromDevice({ onSuccess, onNavigate, setError }) {
  const handleRestore = () => {
    try {
      const raw = localStorage.getItem('kliq365-sync-storage');
      if (!raw) {
        setError?.('No saved account found on this device.');
        return;
      }
      const parsed = JSON.parse(raw);
      const persistedUser = parsed?.state?.user;
      if (!persistedUser?.id) {
        setError?.('No saved account found on this device.');
        return;
      }
      const updateUser = useSyncStore.getState().updateUser;
      updateUser({
        id: persistedUser.id,
        username: persistedUser.username,
        name: persistedUser.name,
        email: persistedUser.email,
        avatar: persistedUser.avatar || PLACEHOLDER_AVATAR,
        role: persistedUser.role || 'user',
        verified: !!persistedUser.verified,
        followers: persistedUser.followers ?? 0,
        following: persistedUser.following ?? 0,
        posts: persistedUser.posts ?? 0,
        bio: persistedUser.bio ?? '',
        location: persistedUser.location ?? '',
        website: persistedUser.website ?? '',
        coverPhoto: persistedUser.coverPhoto ?? '',
      });
      setError?.('');
      onSuccess?.();
      onNavigate?.('/');
    } catch (e) {
      setError?.(e?.message || 'Restore failed.');
    }
  };

  return (
    <p className="mt-4 text-center">
      <button
        type="button"
        onClick={handleRestore}
        className="text-sm text-[#8b5cf6] hover:text-[#a78bfa] hover:underline font-medium"
      >
        Restore account from this device
      </button>
    </p>
  );
}

/**
 * Login landing page. Users enter credentials; on success, sets hasEntered and redirects to home.
 * Legacy users: persisted data in localStorage loads automatically. Seed user match restores profile.
 * @param {{ onLoginSuccess: () => void }} props
 */
export default function Login({ onLoginSuccess }) {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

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
      const updateUser = useSyncStore.getState().updateUser;

      // 1. Always try backend API first (works with VITE_API_URL or same-origin /api)
      let apiFailedWithAuthError = false;
      try {
        const { token, user } = await apiClient.auth.login({ email: normalizedEmail, password });
        apiClient.auth.setToken(token);
        updateUser(mapApiUserToSync(user));
        onLoginSuccess?.();
        navigate('/');
        return;
      } catch (apiErr) {
        // If server is reachable but credentials are wrong / user not found, remember that
        if (apiErr?.status === 401 || apiErr?.status === 404) {
          apiFailedWithAuthError = true;
        } else {
          // Network / server error – surface it and stop
          setError(apiErr?.data?.message || apiErr.message || 'Unable to sign in. Please try again.');
          return;
        }
      }

      // 2. Fallback: persisted localStorage (legacy users on this device)
      try {
        const raw = localStorage.getItem('kliq365-sync-storage');
        if (raw) {
          const parsed = JSON.parse(raw);
          const persistedUser = parsed?.state?.user;
          if (persistedUser?.email && persistedUser.email.toLowerCase() === normalizedEmail) {
            updateUser({
              id: persistedUser.id,
              username: persistedUser.username,
              name: persistedUser.name,
              email: persistedUser.email,
              avatar: persistedUser.avatar || PLACEHOLDER_AVATAR,
              role: persistedUser.role || 'user',
              verified: !!persistedUser.verified,
              followers: persistedUser.followers ?? 0,
              following: persistedUser.following ?? 0,
              posts: persistedUser.posts ?? 0,
              bio: persistedUser.bio ?? '',
              location: persistedUser.location ?? '',
              website: persistedUser.website ?? '',
              coverPhoto: persistedUser.coverPhoto ?? '',
            });
            onLoginSuccess?.();
            navigate('/');
            return;
          }
        }
      } catch (_) {}

      // If backend said credentials were invalid, prefer that message; otherwise legacy fallback message
      if (apiFailedWithAuthError) {
        setError('Invalid email or password.');
      } else {
        setError('No account found with that email. Please register to create an account.');
      }
    } catch (err) {
      setError(err?.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white font-[Outfit,sans-serif] flex flex-col">
      <div className="fixed inset-0 pointer-events-none overflow-hidden">
        <div className="absolute top-[-20%] left-[20%] w-[600px] h-[600px] bg-[rgba(79,124,255,0.12)] rounded-full blur-[120px]" />
        <div className="absolute bottom-[-10%] right-[20%] w-[500px] h-[500px] bg-[rgba(139,92,246,0.1)] rounded-full blur-[120px]" />
      </div>

      <header className="relative z-10 py-4 px-6 flex items-center justify-between border-b border-white/10 bg-[rgba(10,10,15,0.85)] backdrop-blur-xl">
        <Link to="/" className="flex items-center gap-3 no-underline text-white">
          <img src={LOGO_URL} alt="KLIQ365" className="w-12 h-12 rounded-full object-cover shadow-lg" />
          <span className="text-xl font-extrabold">
            <span className="text-[#4f7cff]">KL</span>
            <span className="text-[#8b5cf6]">IQ</span>
            <span className="bg-gradient-to-r from-[#67e8f9] to-[#6ee7b7] bg-clip-text text-transparent">365</span>
          </span>
        </Link>
        <Link to="/showcase" className="text-[#9ca3af] hover:text-white text-sm font-medium transition-colors no-underline">
          ← Back to showcase
        </Link>
      </header>

      <main className="relative z-10 flex-1 flex items-center justify-center px-6 py-16">
        <div className="w-full max-w-md bg-[rgba(20,20,31,0.9)] backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-white mb-2">Welcome back</h1>
            <p className="text-[#9ca3af] text-sm">Sign in to continue to KLIQ365</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label htmlFor="email" className="block text-sm font-medium text-[#9ca3af] mb-2">
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-[#6b7280] focus:outline-none focus:ring-2 focus:ring-[#4f7cff] focus:border-transparent transition"
                autoComplete="email"
              />
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-[#9ca3af] mb-2">
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-[#6b7280] focus:outline-none focus:ring-2 focus:ring-[#4f7cff] focus:border-transparent transition"
                autoComplete="current-password"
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
              {loading ? 'Signing in…' : 'Log in'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#9ca3af]">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="text-[#67e8f9] hover:underline font-medium">
              Get Started
            </Link>
          </p>
          <RestoreFromDevice onSuccess={onLoginSuccess} onNavigate={navigate} setError={setError} />
        </div>
      </main>
    </div>
  );
}
