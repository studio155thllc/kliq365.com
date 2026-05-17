/**
 * Start a 1:1 call — signaling invite when possible, or shared room by username.
 */
import { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Phone, ArrowLeft } from 'lucide-react';
import { inviteCall } from '@/lib/callsApi';
import { useSyncStore } from '@/store/syncStore';
import { Button } from '@/components/ui/button';

export default function StartCallPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const user = useSyncStore((s) => s.user);
  const realUsers = useSyncStore((s) => s.realUsers) || [];
  const resolveProfileByUsername = useSyncStore((s) => s.resolveProfileByUsername);
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const u = searchParams.get('u') || searchParams.get('user');
    if (u) setUsername((prev) => prev || decodeURIComponent(u).replace(/^@/, ''));
  }, [searchParams]);

  const submit = async (e) => {
    e.preventDefault();
    const u = username.trim().replace(/^@/, '');
    if (!u) {
      setError('Enter a username.');
      return;
    }
    if (user?.username && u.toLowerCase() === String(user.username).toLowerCase()) {
      setError('You cannot call yourself.');
      return;
    }
    setError('');
    setLoading(true);
    try {
      const localMatch = realUsers.find(
        (ru) => (ru.username || '').toLowerCase() === u.toLowerCase(),
      );
      if (!localMatch) {
        await resolveProfileByUsername(u).catch(() => {});
      }
      const refreshed = useSyncStore.getState().realUsers || [];
      const match =
        refreshed.find((ru) => (ru.username || '').toLowerCase() === u.toLowerCase()) ||
        localMatch;

      const data = await inviteCall({
        calleeUsername: u,
        calleeUserId: match?.id,
        callerId: user?.id,
      });
      const ch = data.channelName || '';
      if (!ch) {
        setError('Could not create a call room. Try again.');
        return;
      }
      navigate(`/call/${encodeURIComponent(ch)}`);
    } catch (err) {
      setError(err.message || 'Could not start call');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white flex flex-col">
      <header className="h-14 flex items-center px-4 border-b border-white/10">
        <button
          type="button"
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-gray-400 hover:text-white"
          aria-label="Back"
        >
          <ArrowLeft className="w-5 h-5" />
          Back
        </button>
      </header>
      <main className="flex-1 flex flex-col items-center justify-center p-6 max-w-md mx-auto w-full">
        <div className="w-16 h-16 rounded-2xl bg-indigo-500/20 flex items-center justify-center mb-6">
          <Phone className="w-8 h-8 text-indigo-400" aria-hidden />
        </div>
        <h1 className="text-2xl font-bold text-center mb-2">Call someone</h1>
        <p className="text-gray-400 text-center text-sm mb-8">
          Enter their Kliq365 username. If they have the app open, they can get a ring notification;
          otherwise share the room link after you join.
        </p>
        <form onSubmit={submit} className="w-full space-y-4">
          <label className="block text-sm text-gray-400" htmlFor="callee-username">
            Username
          </label>
          <input
            id="callee-username"
            type="text"
            autoComplete="username"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="@friend"
            className="w-full rounded-xl bg-white/10 border border-white/15 px-4 py-3 text-white placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-indigo-500"
          />
          {error && (
            <p className="text-sm text-red-400" role="alert">
              {error}
            </p>
          )}
          <Button
            type="submit"
            disabled={loading}
            className="w-full h-12 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500"
          >
            {loading ? 'Starting…' : 'Ring & join room'}
          </Button>
        </form>
      </main>
    </div>
  );
}
