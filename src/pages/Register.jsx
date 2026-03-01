import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useSyncStore } from '@/store/syncStore';
import { PLACEHOLDER_AVATAR } from '@/data';
import { createDefaultProfileShowcase } from '@/types/profileShowcase';
import { apiClient } from '@/api/standaloneClient';
import { putUser } from '@/data/kliq365Db';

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
 * New user registration page. Uses backend API when available, else local storage.
 * @param {{ onRegisterSuccess: () => void }} props
 */
export default function Register({ onRegisterSuccess }) {
  const navigate = useNavigate();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!name.trim()) {
      setError('Please enter your name.');
      return;
    }
    if (!email.trim()) {
      setError('Please enter your email.');
      return;
    }
    if (!username.trim()) {
      setError('Please choose a username.');
      return;
    }
    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    setLoading(true);
    try {
      const apiUrl = import.meta.env?.VITE_API_URL;
      if (apiUrl) {
        const { token, user } = await apiClient.auth.register({
          email: email.trim().toLowerCase(),
          password,
          name: name.trim(),
          username: username.trim().replace(/^@/, '').replace(/\s/g, ''),
        });
        apiClient.auth.setToken(token);
        const syncUser = mapApiUserToSync(user);
        useSyncStore.getState().updateUser(syncUser);
        useSyncStore.setState({
          followingUsernames: [],
          profileShowcase: createDefaultProfileShowcase(syncUser.email),
        });
        try {
          await putUser({ ...syncUser, migratedAt: new Date().toISOString() });
          useSyncStore.getState().addRealUser?.(syncUser);
        } catch (putErr) {
          console.warn('[Register] putUser (API) failed:', putErr?.message ?? putErr);
        }
      } else {
        const newUser = {
          id: `user_${Date.now()}_${username.trim().toLowerCase().replace(/\s/g, '')}`,
          username: username.trim().replace(/^@/, '').replace(/\s/g, '') || `user${Date.now()}`,
          name: name.trim(),
          email: email.trim().toLowerCase(),
          avatar: PLACEHOLDER_AVATAR,
          role: 'user',
          verified: false,
          followers: 0,
          following: 0,
          posts: 0,
          bio: '',
          location: '',
          website: '',
          coverPhoto: '',
        };
        useSyncStore.getState().updateUser(newUser);
        useSyncStore.setState({
          followingUsernames: [],
          profileShowcase: createDefaultProfileShowcase(newUser.email),
        });
        try {
          await putUser({ ...newUser, migratedAt: new Date().toISOString() });
          useSyncStore.getState().addRealUser?.(newUser);
        } catch (putErr) {
          console.warn('[Register] putUser (local) failed:', putErr?.message ?? putErr);
        }
      }
      onRegisterSuccess?.();
      navigate('/');
    } catch (err) {
      const msg = err?.data?.message || err?.message || 'Registration failed. Please try again.';
      // Log error for debugging/monitoring rather than silently swallowing
      console.error('[Register] registration failed:', err);
      setError(msg);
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

      <main className="relative z-10 flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md bg-[rgba(20,20,31,0.9)] backdrop-blur-xl border border-white/10 rounded-3xl p-8 shadow-2xl">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-white mb-2">Create your account</h1>
            <p className="text-[#9ca3af] text-sm">Join KLIQ365 and start connecting today</p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-[#9ca3af] mb-2">
                Full name
              </label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-[#6b7280] focus:outline-none focus:ring-2 focus:ring-[#4f7cff] focus:border-transparent transition"
                autoComplete="name"
              />
            </div>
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
              <label htmlFor="username" className="block text-sm font-medium text-[#9ca3af] mb-2">
                Username
              </label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value.replace(/[^a-zA-Z0-9_]/g, ''))}
                placeholder="username"
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-[#6b7280] focus:outline-none focus:ring-2 focus:ring-[#4f7cff] focus:border-transparent transition"
                autoComplete="username"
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
                placeholder="At least 6 characters"
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-white placeholder-[#6b7280] focus:outline-none focus:ring-2 focus:ring-[#4f7cff] focus:border-transparent transition"
                autoComplete="new-password"
              />
            </div>
            {error && (
              <p className="text-sm text-red-400 bg-red-500/10 px-4 py-2 rounded-lg">{error}</p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl font-semibold bg-gradient-to-r from-[#6ee7b7] to-[#67e8f9] text-[#0a0a0f] hover:opacity-90 active:scale-[0.98] transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Creating account…' : 'Create account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-[#9ca3af]">
            Already have an account?{' '}
            <Link to="/login" className="text-[#67e8f9] hover:underline font-medium">
              Log in
            </Link>
          </p>
        </div>
      </main>
    </div>
  );
}