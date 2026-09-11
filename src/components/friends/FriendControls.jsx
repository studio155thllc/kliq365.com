/**
 * Friend-request UI, self-contained so it can drop into any screen with minimal
 * edits. Talks to the backend friend endpoints via the standalone client.
 *
 *  <FriendButton username="jane" />      — send request / show status / respond
 *  <FriendRequestsInbox />               — incoming requests with Accept/Decline
 */
import { useCallback, useEffect, useState } from 'react';
import { UserPlus, Clock, Users, Check, X } from 'lucide-react';
import { apiClient } from '@/api/standaloneClient';

const isAuthed = () => Boolean(apiClient?.auth?.getToken?.());

export function FriendButton({ username, className = '' }) {
  const [status, setStatus] = useState(null); // none | requested | incoming | friends
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    if (!username || !isAuthed()) {
      setStatus(null);
      return undefined;
    }
    apiClient.social
      .friendStatus(username)
      .then((r) => active && setStatus(r?.status || 'none'))
      .catch(() => active && setStatus(null));
    return () => {
      active = false;
    };
  }, [username]);

  const onClick = useCallback(async () => {
    if (busy || !username) return;
    setBusy(true);
    try {
      if (status === 'none' || status === 'declined') {
        const r = await apiClient.social.sendFriendRequest(username);
        setStatus(r?.status || 'requested');
      } else if (status === 'incoming') {
        // Accept the pending request from this user.
        const { incoming = [] } = await apiClient.social.getFriendRequests();
        const match = incoming.find((x) => x.user?.username?.toLowerCase() === username.toLowerCase());
        if (match) {
          const r = await apiClient.social.respondFriendRequest(match.id, true);
          setStatus(r?.status === 'friends' ? 'friends' : 'none');
        }
      }
      // 'requested' and 'friends' are terminal here (no-op on tap).
    } catch {
      /* leave status as-is */
    } finally {
      setBusy(false);
    }
  }, [busy, status, username]);

  if (status === null) return null; // not authed or still loading / errored

  const label =
    status === 'friends'
      ? 'Friends'
      : status === 'requested'
        ? 'Requested'
        : status === 'incoming'
          ? 'Accept request'
          : 'Add friend';
  const Icon = status === 'friends' ? Users : status === 'requested' ? Clock : status === 'incoming' ? Check : UserPlus;
  const disabled = busy || status === 'requested' || status === 'friends';

  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className={`px-6 py-2.5 rounded-xl font-semibold flex items-center justify-center gap-2 ${
        status === 'friends' || status === 'requested'
          ? 'bg-white/10 text-white'
          : 'text-white'
      } ${disabled ? 'opacity-70' : ''} ${className}`}
      style={
        status === 'friends' || status === 'requested'
          ? undefined
          : { background: 'linear-gradient(135deg, #6366f1, #8b5cf6)' }
      }
    >
      <Icon className="w-4 h-4" aria-hidden />
      {busy ? 'Working…' : label}
    </button>
  );
}

export function FriendRequestsInbox({ className = '' }) {
  const [incoming, setIncoming] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [acting, setActing] = useState(null);

  const load = useCallback(() => {
    if (!isAuthed()) {
      setLoaded(true);
      return;
    }
    apiClient.social
      .getFriendRequests()
      .then((r) => setIncoming(Array.isArray(r?.incoming) ? r.incoming : []))
      .catch(() => setIncoming([]))
      .finally(() => setLoaded(true));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const respond = async (id, accept) => {
    setActing(id);
    try {
      await apiClient.social.respondFriendRequest(id, accept);
      setIncoming((prev) => prev.filter((x) => x.id !== id));
    } catch {
      /* keep row on failure */
    } finally {
      setActing(null);
    }
  };

  if (!loaded || incoming.length === 0) return null;

  return (
    <div className={`mb-4 ${className}`}>
      <p className="text-sm font-semibold mb-2 text-white">Friend requests</p>
      <div className="space-y-2">
        {incoming.map((r) => (
          <div key={r.id} className="flex items-center gap-3 rounded-xl bg-white/5 p-2.5">
            {r.user?.avatarUrl ? (
              <img src={r.user.avatarUrl} alt="" className="w-10 h-10 rounded-full object-cover" />
            ) : (
              <span className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-sm font-semibold text-white">
                {(r.user?.displayName || r.user?.username || '?').charAt(0).toUpperCase()}
              </span>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-white truncate">{r.user?.displayName || r.user?.username}</p>
              <p className="text-xs text-white/60 truncate">@{r.user?.username}</p>
            </div>
            <button
              type="button"
              onClick={() => respond(r.id, true)}
              disabled={acting === r.id}
              aria-label={`Accept friend request from ${r.user?.username}`}
              className="px-3 py-1.5 rounded-lg text-sm font-semibold text-white flex items-center gap-1 disabled:opacity-60"
              style={{ background: 'linear-gradient(135deg, #059669, #10b981)' }}
            >
              <Check className="w-4 h-4" aria-hidden /> Accept
            </button>
            <button
              type="button"
              onClick={() => respond(r.id, false)}
              disabled={acting === r.id}
              aria-label={`Decline friend request from ${r.user?.username}`}
              className="px-3 py-1.5 rounded-lg text-sm font-semibold text-white/80 bg-white/10 flex items-center gap-1 disabled:opacity-60"
            >
              <X className="w-4 h-4" aria-hidden /> Decline
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}

export default FriendButton;
