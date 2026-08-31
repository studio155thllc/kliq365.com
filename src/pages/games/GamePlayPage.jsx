/**
 * Unified game client — poker table, daily puzzle, squad lobbies (Fortnite / Valorant / Minecraft).
 * Uses /api/games/* session API.
 */
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ChevronLeft, Copy, Check, Users, Play } from 'lucide-react';
import { getGameBySlug, GAMES_CATALOG } from '@/constants/gamesCatalog';
import gamesApi from '@/api/gamesApi';
import { getAuthToken } from '@/lib/authToken';
import { authPathWithNext } from '@/lib/safeReturnUrl';
import SEOEnhanced from '@/components/SEOEnhanced';

export const PLAYABLE_GAME_SLUGS = ['poker', 'puzzles', 'fortnite', 'valorant', 'minecraft'];

export default function GamePlayPage({ slug: slugProp, embedded = false }) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const slug = slugProp || '';
  const game = getGameBySlug(slug);
  const authed = !!getAuthToken();

  const [session, setSession] = useState(null);
  const [sessions, setSessions] = useState([]);
  const [puzzle, setPuzzle] = useState(null);
  const [answer, setAnswer] = useState('');
  const [feedback, setFeedback] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [platformId, setPlatformId] = useState('');
  const [roomCode, setRoomCode] = useState('');

  const load = useCallback(async () => {
    if (!game || !authed) return;
    setError('');
    try {
      if (game.mode === 'solo') {
        const { id, prompt, hint } = await gamesApi.dailyPuzzle();
        setPuzzle({ id, prompt, hint });
        const { sessions: list } = await gamesApi.listSessions(slug);
        setSessions(list);
        if (list[0]) setSession(list[0]);
      } else {
        const { sessions: list } = await gamesApi.listSessions(slug);
        setSessions(list);
        const invite = searchParams.get('invite');
        if (invite) {
          const match = list.find((s) => s.inviteCode === invite.toUpperCase());
          if (match) {
            setSession(match);
          } else if (authed) {
            try {
              const { session: found } = await gamesApi.getSessionByInvite(invite);
              if (found) {
                const { session: joined } = await gamesApi.joinSession(found.id, invite);
                setSession(joined);
                setSessions((prev) => [joined, ...prev.filter((s) => s.id !== joined.id)]);
              }
            } catch {
              /* invite lookup failed */
            }
          }
        }
      }
    } catch (e) {
      setError(e.message || 'Could not load game');
    }
  }, [game, authed, slug, searchParams]);

  useEffect(() => {
    load();
  }, [load]);

  const startSession = async () => {
    if (!authed) {
      navigate(authPathWithNext(`/games/${slug}`));
      return;
    }
    setLoading(true);
    setError('');
    try {
      const { session: s } = await gamesApi.createSession(slug, {});
      setSession(s);
      setSessions((prev) => [s, ...prev]);
      if (game.mode === 'solo' && puzzle) {
        setFeedback('Session ready — submit your answer below.');
      }
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const copyInvite = () => {
    if (!session) return;
    const url = `${window.location.origin}/games/${slug}?invite=${session.inviteCode}`;
    navigator.clipboard.writeText(url).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  const saveSquad = async () => {
    if (!session) return;
    setLoading(true);
    try {
      await gamesApi.updateSession(session.id, { platformId, roomCode });
      if (platformId) await gamesApi.action(session.id, 'ready');
      const { session: s } = await gamesApi.getSession(session.id);
      setSession(s);
      setFeedback('Squad info saved.');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  const pokerAction = async (action) => {
    if (!session) return;
    try {
      const result = await gamesApi.action(session.id, action);
      setSession(result.session);
    } catch (e) {
      setError(e.message);
    }
  };

  const submitPuzzle = async () => {
    if (!session || !answer.trim()) return;
    setLoading(true);
    try {
      const result = await gamesApi.action(session.id, 'submit_puzzle', { answer: answer.trim() });
      setSession(result.session);
      setFeedback(result.correct ? 'Correct! 🎉' : 'Not quite — try again.');
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  if (!game) {
    return (
      <div className="min-h-screen bg-[#0a0a0f] text-white flex items-center justify-center">
        <p>Game not found. <Link to="/games" className="text-cyan-400">Back to hub</Link></p>
      </div>
    );
  }

  const shellClass = embedded ? '' : 'min-h-screen bg-[#0a0a0f] text-white';

  return (
    <div className={`${shellClass} font-['Outfit',sans-serif]`}>
      <SEOEnhanced title={`${game.name} · KLIQ365 Games`} description={game.description || ''} />
      {!embedded && (
        <header className="border-b border-white/10 px-4 py-4 flex items-center gap-4">
          <Link to="/games" className="p-2 rounded-xl hover:bg-white/5">
            <ChevronLeft className="w-6 h-6" />
          </Link>
          <span className="text-2xl">{game.icon}</span>
          <div>
            <h1 className="text-xl font-bold">{game.name}</h1>
            <p className="text-sm text-gray-400">{game.description}</p>
          </div>
        </header>
      )}

      <main className="max-w-lg mx-auto px-4 py-8 space-y-6">
        {!authed && (
          <div className="rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm">
            <Link to={authPathWithNext(`/games/${slug}`)} className="text-amber-200 font-semibold underline">
              Sign in
            </Link>{' '}
            to create sessions and play with friends.
          </div>
        )}

        {error && <p className="text-red-400 text-sm">{error}</p>}
        {feedback && <p className="text-emerald-400 text-sm">{feedback}</p>}

        {game.mode === 'solo' && puzzle && (
          <section className="rounded-2xl border border-white/10 bg-white/5 p-6 space-y-4">
            <p className="text-xs uppercase tracking-wider text-violet-300">Daily puzzle</p>
            <p className="text-lg font-medium">{puzzle.prompt}</p>
            <p className="text-xs text-gray-500">{puzzle.hint}</p>
            {!session && authed && (
              <button type="button" onClick={startSession} disabled={loading} className="w-full py-3 rounded-xl bg-violet-600 font-bold">
                Start today&apos;s run
              </button>
            )}
            {session && (
              <>
                <input
                  value={answer}
                  onChange={(e) => setAnswer(e.target.value)}
                  placeholder="Your answer"
                  className="w-full px-4 py-3 rounded-xl bg-black/30 border border-white/10"
                />
                <button type="button" onClick={submitPuzzle} disabled={loading} className="w-full py-3 rounded-xl bg-violet-600 font-bold">
                  Submit
                </button>
                {session.state?.solved && <p className="text-emerald-400 font-semibold">Solved in {session.state.attempts} attempt(s)</p>}
              </>
            )}
          </section>
        )}

        {game.mode === 'table' && (
          <section className="rounded-2xl border border-white/10 bg-white/5 p-6 space-y-4">
            {!session ? (
              <button type="button" onClick={startSession} disabled={loading || !authed} className="w-full py-3 rounded-xl bg-red-700 font-bold flex items-center justify-center gap-2">
                <Play className="w-5 h-5" /> Open table
              </button>
            ) : (
              <>
                <p className="text-sm text-gray-400">Invite: <strong className="text-white">{session.inviteCode}</strong></p>
                <button type="button" onClick={copyInvite} className="flex items-center gap-2 text-cyan-400 text-sm">
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} Copy invite link
                </button>
                <p className="text-sm">Phase: {session.state?.phase || 'waiting'}</p>
                <div className="flex gap-2 flex-wrap">
                  {session.hostUserId && (
                    <button type="button" onClick={() => pokerAction('deal')} className="px-4 py-2 rounded-lg bg-red-600 text-sm font-semibold">
                      Deal
                    </button>
                  )}
                  <button type="button" onClick={() => pokerAction('call')} className="px-4 py-2 rounded-lg bg-white/10 text-sm">Call</button>
                  <button type="button" onClick={() => pokerAction('fold')} className="px-4 py-2 rounded-lg bg-white/10 text-sm">Fold</button>
                </div>
                <ul className="text-sm text-gray-400 space-y-1">
                  {(session.players || []).map((p) => (
                    <li key={p.userId}>• {p.name || p.username}</li>
                  ))}
                </ul>
              </>
            )}
          </section>
        )}

        {game.mode === 'squad' && (
          <section className="rounded-2xl border border-white/10 bg-white/5 p-6 space-y-4">
            {!session ? (
              <button type="button" onClick={startSession} disabled={loading || !authed} className="w-full py-3 rounded-xl bg-cyan-700 font-bold flex items-center justify-center gap-2">
                <Users className="w-5 h-5" /> Create squad lobby
              </button>
            ) : (
              <>
                <button type="button" onClick={copyInvite} className="flex items-center gap-2 text-cyan-400 text-sm">
                  {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />} Invite: {session.inviteCode}
                </button>
                <label className="block text-sm text-gray-400">
                  Your {game.name} ID
                  <input value={platformId} onChange={(e) => setPlatformId(e.target.value)} className="mt-1 w-full px-4 py-2 rounded-xl bg-black/30 border border-white/10" placeholder="Epic / Riot / Gamertag" />
                </label>
                <label className="block text-sm text-gray-400">
                  Lobby / room code
                  <input value={roomCode} onChange={(e) => setRoomCode(e.target.value)} className="mt-1 w-full px-4 py-2 rounded-xl bg-black/30 border border-white/10" placeholder="Party code" />
                </label>
                <button type="button" onClick={saveSquad} disabled={loading} className="w-full py-3 rounded-xl bg-cyan-600 font-bold">
                  Save & mark ready
                </button>
                <ul className="text-sm space-y-2">
                  {(session.players || []).map((p) => (
                    <li key={p.userId} className="flex justify-between border-b border-white/5 pb-2">
                      <span>{p.name || p.username}</span>
                      <span className="text-gray-500">{p.platformId || '—'}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </section>
        )}

        {sessions.length > 1 && (
          <section>
            <h2 className="text-sm font-semibold text-gray-400 mb-2">Your sessions</h2>
            <ul className="space-y-2 text-sm">
              {sessions.slice(0, 5).map((s) => (
                <li key={s.id}>
                  <button type="button" className="text-cyan-400 hover:underline" onClick={() => setSession(s)}>
                    {s.status} · {new Date(s.created_at).toLocaleDateString()}
                  </button>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
    </div>
  );
}

export { GAMES_CATALOG };
