import { useState, useEffect, useRef, useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Camera, Eye, EyeOff } from 'lucide-react';
import { useSyncStore } from '@/store/syncStore';
import SEOEnhanced from '@/components/SEOEnhanced';
import { PLACEHOLDER_AVATAR } from '@/data';
import { createDefaultProfileShowcase } from '@/types/profileShowcase';
import { apiClient } from '@/api/standaloneClient';
import { putUser } from '@/data/kliq365Db';
import { PROFILE_PHOTO_MAX_BYTES, PROFILE_PHOTO_MAX_MB } from '@/constants/profileUpload';
import { uploadRegistrationPhoto } from '@/utils/upload';
import { evaluatePasswordStrength } from '@/lib/passwordStrength';
import { authPathWithNext, getSafeReturnPathFromSearch } from '@/lib/safeReturnUrl';

const ACCEPT_PHOTO = 'image/jpeg,image/png,image/webp,image/gif';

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
  const [searchParams] = useSearchParams();
  const returnTo = getSafeReturnPathFromSearch(searchParams) || '/profile';
  const inviteFrom = String(searchParams.get('invite') || '')
    .trim()
    .replace(/^@/, '')
    .toLowerCase();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const photoInputRef = useRef(null);

  const passwordStrength = useMemo(() => evaluatePasswordStrength(password), [password]);

  const normalizeUsername = (raw) =>
    String(raw || '')
      .trim()
      .replace(/^@/, '')
      .replace(/\s/g, '')
      .toLowerCase();

  const isUsernameTakenLocally = (candidate) => {
    const want = normalizeUsername(candidate);
    if (!want) return false;
    const state = useSyncStore.getState();
    const pool = [
      ...(Array.isArray(state.realUsers) ? state.realUsers : []),
      state.user,
    ].filter(Boolean);
    return pool.some((u) => normalizeUsername(u.username) === want);
  };

  useEffect(() => {
    if (!photoFile) {
      setPhotoPreview('');
      return;
    }
    const url = URL.createObjectURL(photoFile);
    setPhotoPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photoFile]);

  const onPhotoChange = (e) => {
    const f = e.target.files?.[0];
    setError('');
    if (!f) {
      setPhotoFile(null);
      return;
    }
    if (!f.type.startsWith('image/')) {
      setError('Please choose an image (JPEG, PNG, WebP, or GIF).');
      e.target.value = '';
      return;
    }
    if (f.size > PROFILE_PHOTO_MAX_BYTES) {
      setError(`Image must be under ${PROFILE_PHOTO_MAX_MB} MB.`);
      e.target.value = '';
      return;
    }
    setPhotoFile(f);
  };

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
    const cleanUsername = normalizeUsername(username);
    if (cleanUsername.length < 3) {
      setError('Username must be at least 3 characters.');
      return;
    }
    if (isUsernameTakenLocally(cleanUsername)) {
      setError('That username is already taken. Please choose another.');
      return;
    }
    if (!passwordStrength.ok) {
      setError(passwordStrength.message || 'Please choose a stronger password.');
      return;
    }
    if (!photoFile) {
      setError('Please upload a profile photo.');
      return;
    }

    setLoading(true);
    try {
      let avatar;
      try {
        avatar = await uploadRegistrationPhoto(photoFile);
      } catch (uploadErr) {
        setError(uploadErr?.message || 'Could not process your photo. Try another image.');
        return;
      }

      const dataUrlSignup = typeof avatar === 'string' && avatar.startsWith('data:image/');

      if (dataUrlSignup) {
        const newUser = {
          id: `user_${Date.now()}_${cleanUsername}`,
          username: cleanUsername,
          name: name.trim(),
          email: email.trim().toLowerCase(),
          avatar,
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
        useSyncStore.getState().replaceUser(newUser);
        useSyncStore.setState({
          followingUsernames: [],
          profileShowcase: createDefaultProfileShowcase(newUser.email),
        });
        try {
          await putUser({ ...newUser, migratedAt: new Date().toISOString() });
          useSyncStore.getState().addRealUser?.(newUser);
        } catch (putErr) {
          console.warn('[Register] putUser (offline) failed:', putErr?.message ?? putErr);
        }
        onRegisterSuccess?.();
        navigate(returnTo, { replace: true });
        return;
      }

      try {
        const { token, user } = await apiClient.auth.register({
          email: email.trim().toLowerCase(),
          password,
          name: name.trim(),
          username: cleanUsername,
          avatar,
        });
        apiClient.auth.setToken(token, { remember: true });
        const syncUser = mapApiUserToSync(user);
        useSyncStore.getState().replaceUser(syncUser);
        useSyncStore.setState({
          profileShowcase: createDefaultProfileShowcase(syncUser.email),
        });
        await useSyncStore.getState().syncFollowingFromServer?.();
        if (inviteFrom) {
          try {
            await useSyncStore.getState().followUser?.(inviteFrom);
          } catch {
            /* invite follow is best-effort */
          }
        }
        try {
          await putUser({ ...syncUser, migratedAt: new Date().toISOString() });
          useSyncStore.getState().addRealUser?.(syncUser);
        } catch (putErr) {
          console.warn('[Register] putUser (API) failed:', putErr?.message ?? putErr);
        }
        onRegisterSuccess?.();
        navigate(returnTo, { replace: true });
        return;
      } catch (apiErr) {
        const st = apiErr?.status;
        if (st === 400 || st === 403 || st === 409) {
          setError(apiErr?.data?.message || apiErr.message || 'Registration failed.');
          return;
        }
        console.warn('[Register] API unavailable, local account only:', apiErr?.message ?? apiErr);
      }

      if (isUsernameTakenLocally(cleanUsername)) {
        setError('That username is already taken. Please choose another.');
        return;
      }

      const newUser = {
        id: `user_${Date.now()}_${cleanUsername}`,
        username: cleanUsername,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        avatar,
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
      useSyncStore.getState().replaceUser(newUser);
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
      onRegisterSuccess?.();
      navigate(returnTo, { replace: true });
    } catch (err) {
      const msg = err?.data?.message || err?.message || 'Registration failed. Please try again.';
      console.error('[Register] registration failed:', err);
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-[#0a0a0f] text-gray-900 dark:text-white font-[Outfit,sans-serif] flex flex-col">
      <SEOEnhanced
        title="Create your account"
        description="Create your KLIQ365 account to start posting content, joining communities, messaging friends, and using creator-focused social tools."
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

      <main className="relative z-10 flex-1 flex flex-col px-6 py-12">
        <div className="flex flex-1 items-center justify-center w-full">
        <div className="w-full max-w-md bg-white/95 dark:bg-[rgba(20,20,31,0.9)] backdrop-blur-xl border border-gray-200 dark:border-white/10 rounded-3xl p-8 shadow-2xl">
          <div className="text-center mb-8">
            <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Create your account</h1>
            <p className="text-gray-600 dark:text-[#9ca3af] text-sm">
              {inviteFrom
                ? `Invited by @${inviteFrom} — join KLIQ365 and you will follow them automatically.`
                : 'Join KLIQ365 to post, message friends, and grow with your community.'}
            </p>
          </div>

          <h2 id="register-form-heading" className="text-base font-semibold text-gray-900 dark:text-white mb-4">
            Your profile details
          </h2>
          <form onSubmit={handleSubmit} className="space-y-4" aria-labelledby="register-form-heading">
            <div>
              <span className="block text-sm font-medium text-gray-600 dark:text-[#9ca3af] mb-2">
                Profile photo <span className="text-red-500">*</span>
              </span>
              <div className="flex items-center gap-4">
                <div className="relative w-24 h-24 rounded-full overflow-hidden bg-gray-200 dark:bg-white/10 shrink-0 border border-gray-300 dark:border-white/10 flex items-center justify-center">
                  {photoPreview ? (
                    <img src={photoPreview} alt="" className="w-full h-full object-cover" />
                  ) : (
                    <Camera className="w-10 h-10 text-gray-400" aria-hidden />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <input
                    ref={photoInputRef}
                    id="profile-photo"
                    type="file"
                    accept={ACCEPT_PHOTO}
                    className="hidden"
                    onChange={onPhotoChange}
                  />
                  <button
                    type="button"
                    onClick={() => photoInputRef.current?.click()}
                    className="px-4 py-2 rounded-xl text-sm font-medium border border-gray-300 dark:border-white/15 bg-white dark:bg-white/5 text-gray-900 dark:text-white hover:bg-gray-50 dark:hover:bg-white/10 transition"
                  >
                    {photoFile ? 'Change photo' : 'Choose photo'}
                  </button>
                  <p className="text-xs text-gray-500 dark:text-[#6b7280] mt-2">
                    Required for new accounts. JPEG, PNG, WebP, or GIF · max {PROFILE_PHOTO_MAX_MB} MB
                  </p>
                </div>
              </div>
            </div>
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-gray-600 dark:text-[#9ca3af] mb-2">
                Full name
              </label>
              <input
                id="name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Your name"
                className="w-full px-4 py-3 rounded-xl bg-white border border-gray-300 text-gray-900 placeholder-gray-500 dark:bg-white/5 dark:border-white/10 dark:text-white dark:placeholder-[#6b7280] focus:outline-none focus:ring-2 focus:ring-[#4f7cff] focus:border-transparent transition"
                autoComplete="name"
              />
            </div>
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
            <div>
              <label htmlFor="username" className="block text-sm font-medium text-gray-600 dark:text-[#9ca3af] mb-2">
                Username
              </label>
              <input
                id="username"
                type="text"
                value={username}
                onChange={(e) => setUsername(e.target.value.replace(/[^a-zA-Z0-9_]/g, '').toLowerCase())}
                placeholder="username"
                className="w-full px-4 py-3 rounded-xl bg-white border border-gray-300 text-gray-900 placeholder-gray-500 dark:bg-white/5 dark:border-white/10 dark:text-white dark:placeholder-[#6b7280] focus:outline-none focus:ring-2 focus:ring-[#4f7cff] focus:border-transparent transition"
                autoComplete="username"
                aria-describedby="username-hint"
              />
              <p id="username-hint" className="text-xs text-gray-500 dark:text-[#6b7280] mt-1.5">
                Unique · letters, numbers, and underscores only · not case-sensitive
              </p>
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-gray-600 dark:text-[#9ca3af] mb-2">
                Password
              </label>
              <div className="relative">
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Create a strong password"
                  className="w-full px-4 py-3 pr-12 rounded-xl bg-white border border-gray-300 text-gray-900 placeholder-gray-500 dark:bg-white/5 dark:border-white/10 dark:text-white dark:placeholder-[#6b7280] focus:outline-none focus:ring-2 focus:ring-[#4f7cff] focus:border-transparent transition"
                  autoComplete="new-password"
                  aria-describedby="password-strength"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 rounded-lg text-gray-500 hover:text-gray-800 dark:text-[#9ca3af] dark:hover:text-white transition"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="w-5 h-5" aria-hidden /> : <Eye className="w-5 h-5" aria-hidden />}
                </button>
              </div>
              {password ? (
                <div id="password-strength" className="mt-2 space-y-2" aria-live="polite">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-gray-600 dark:text-[#9ca3af]">
                      Strength:{' '}
                      <span
                        className={
                          passwordStrength.label === 'strong'
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : passwordStrength.label === 'good'
                              ? 'text-sky-600 dark:text-sky-400'
                              : passwordStrength.label === 'fair'
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-red-600 dark:text-red-400'
                        }
                      >
                        {passwordStrength.label}
                      </span>
                    </span>
                    <div className="flex gap-1" aria-hidden>
                      {[1, 2, 3, 4, 5].map((n) => (
                        <span
                          key={n}
                          className={`h-1.5 w-5 rounded-full ${
                            passwordStrength.score >= n
                              ? passwordStrength.label === 'strong'
                                ? 'bg-emerald-500'
                                : passwordStrength.label === 'good'
                                  ? 'bg-sky-500'
                                  : passwordStrength.label === 'fair'
                                    ? 'bg-amber-500'
                                    : 'bg-red-500'
                              : 'bg-gray-200 dark:bg-white/10'
                          }`}
                        />
                      ))}
                    </div>
                  </div>
                  <ul className="text-xs text-gray-500 dark:text-[#6b7280] space-y-0.5">
                    {passwordStrength.checks.map((c) => (
                      <li key={c.id} className={c.pass ? 'text-emerald-600 dark:text-emerald-400' : ''}>
                        {c.pass ? '✓' : '○'} {c.label}
                      </li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p id="password-strength" className="text-xs text-gray-500 dark:text-[#6b7280] mt-1.5">
                  Use 8+ characters with upper &amp; lowercase, a number, and a symbol.
                </p>
              )}
            </div>
            {error && (
              <p className="text-sm text-red-400 bg-red-500/10 px-4 py-2 rounded-lg">{error}</p>
            )}
            <button
              type="submit"
              disabled={loading}
              className="w-full py-3 px-4 rounded-xl font-semibold bg-gradient-to-r from-[#6ee7b7] to-[#67e8f9] text-gray-900 dark:text-[#0a0a0f] hover:opacity-90 active:scale-[0.98] transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Uploading & creating account…' : 'Create account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-gray-600 dark:text-[#9ca3af]">
            Already have an account?{' '}
            <Link to={authPathWithNext(returnTo)} className="text-cyan-600 hover:underline dark:text-[#67e8f9] font-medium">
              Log in
            </Link>
          </p>
        </div>
        </div>

        <section
          className="w-full max-w-2xl mx-auto mt-12 pb-8 text-gray-600 dark:text-[#9ca3af] text-sm leading-relaxed space-y-4 border-t border-gray-200 dark:border-white/10 pt-10"
          aria-labelledby="register-about-heading"
        >
          <h2 id="register-about-heading" className="text-base font-semibold text-gray-800 dark:text-gray-300">
            Why create a KLIQ365 account?
          </h2>
          <p>
            Registration gives you a single identity across feed, stories, reels-style video, live rooms,
            direct messages, groups, and creator tools where available. You choose a public username so friends
            can find you, and you can refine your profile, interests, and privacy over time without losing
            your history.
          </p>
          <p>
            We ask for your name, email, username, a profile photo, and a password so we can secure your account and recover
            access if you verify your email. Read how we process personal data in our{' '}
            <Link to="/privacy" className="text-cyan-600 hover:underline dark:text-[#67e8f9]">Privacy Policy</Link> and what is
            allowed on the service in our <Link to="/terms" className="text-cyan-600 hover:underline dark:text-[#67e8f9]">Terms of Service</Link>{' '}
            and <Link to="/community" className="text-cyan-600 hover:underline dark:text-[#67e8f9]">Community Standards</Link>.
            You must be old enough to use KLIQ365 under your local rules and our Terms.
          </p>
          <p>
            After you create an account you can explore Discover, follow creators, join conversations, and—on
            supported plans—access Studio, marketplace, jobs, or games. If you already have credentials,{' '}
            <Link to={authPathWithNext(returnTo)} className="text-cyan-600 hover:underline dark:text-[#67e8f9] font-medium">log in here</Link> instead
            of registering again.
          </p>
          <p>
            Questions before you join? Browse the <Link to="/help" className="text-cyan-600 hover:underline dark:text-[#67e8f9]">Help Center</Link>,{' '}
            <Link to="/accessibility" className="text-cyan-600 hover:underline dark:text-[#67e8f9]">accessibility</Link> information, or{' '}
            <Link to="/showcase" className="text-cyan-600 hover:underline dark:text-[#67e8f9]">the product showcase</Link> for a
            feature overview tailored to new visitors.
          </p>
        </section>
      </main>
    </div>
  );
}