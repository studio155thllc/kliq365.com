import { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Phone, PhoneOff } from 'lucide-react';
import { useSyncStore } from '@/store/syncStore';
import { setAppNavigate } from '@/lib/navigateBridge';
import { initMobilePush } from '@/lib/mobilePush';
import { fetchIncomingCalls, acceptCall, declineCall } from '@/lib/callsApi';
import { Button } from '@/components/ui/button';

export default function IncomingCallsShell() {
  const navigate = useNavigate();
  const user = useSyncStore((s) => s.user);
  const [incoming, setIncoming] = useState(null);
  const [busy, setBusy] = useState(false);
  const pushInitStarted = useRef(false);

  useEffect(() => {
    setAppNavigate((to) => navigate(to));
    return () => setAppNavigate(null);
  }, [navigate]);

  useEffect(() => {
    if (!user?.id || user.id === 'guest') {
      pushInitStarted.current = false;
      return undefined;
    }
    if (typeof localStorage === 'undefined' || !localStorage.getItem('auth_token')) return undefined;

    if (!pushInitStarted.current) {
      pushInitStarted.current = true;
      initMobilePush().catch(() => {});
    }

    let cancelled = false;
    const pollMsHidden = 22000;
    const pollMsVisible = 6500;

    const tick = async () => {
      try {
        const { incoming: list } = await fetchIncomingCalls();
        if (cancelled) return;
        setIncoming(Array.isArray(list) && list.length ? list[0] : null);
      } catch {
        if (!cancelled) setIncoming(null);
      }
    };

    tick();
    let interval = setInterval(tick, document.hidden ? pollMsHidden : pollMsVisible);

    const onVis = () => {
      clearInterval(interval);
      tick();
      interval = setInterval(tick, document.hidden ? pollMsHidden : pollMsVisible);
    };
    document.addEventListener('visibilitychange', onVis);

    return () => {
      cancelled = true;
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVis);
    };
  }, [user?.id]);

  const onAccept = useCallback(async () => {
    if (!incoming?.callId || busy) return;
    setBusy(true);
    try {
      await acceptCall(incoming.callId);
      const ch = incoming.channelName || '';
      navigate(`/call/${encodeURIComponent(ch)}`);
      setIncoming(null);
    } catch (e) {
      console.warn(e);
      setIncoming(null);
    } finally {
      setBusy(false);
    }
  }, [incoming, navigate, busy]);

  const onDecline = useCallback(async () => {
    if (!incoming?.callId || busy) return;
    setBusy(true);
    try {
      await declineCall(incoming.callId);
    } catch {
      /* noop */
    } finally {
      setIncoming(null);
      setBusy(false);
    }
  }, [incoming, busy]);

  if (!incoming) return null;

  const name = incoming.callerName || 'Someone';

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-6 bg-black/70 backdrop-blur-md"
      role="dialog"
      aria-labelledby="incoming-call-title"
      aria-modal="true"
    >
      <div className="w-full max-w-sm rounded-3xl border border-white/15 bg-[#12121a] shadow-2xl p-8 text-center space-y-6">
        <div className="mx-auto w-20 h-20 rounded-full bg-emerald-500/20 flex items-center justify-center animate-pulse">
          <Phone className="w-10 h-10 text-emerald-400" aria-hidden />
        </div>
        <div>
          <h2 id="incoming-call-title" className="text-xl font-bold text-white">
            Incoming call
          </h2>
          <p className="text-gray-400 mt-2">{name}</p>
          <p className="text-xs text-gray-500 mt-1 font-mono truncate">{incoming.channelName}</p>
        </div>
        <div className="flex gap-4 justify-center pt-2">
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="rounded-full border-red-500/40 text-red-400 hover:bg-red-500/10 min-w-[120px]"
            onClick={onDecline}
            disabled={busy}
            aria-label="Decline call"
          >
            <PhoneOff className="w-5 h-5 mr-2" />
            Decline
          </Button>
          <Button
            type="button"
            size="lg"
            className="rounded-full bg-emerald-600 hover:bg-emerald-500 min-w-[120px]"
            onClick={onAccept}
            disabled={busy}
            aria-label="Accept call"
          >
            <Phone className="w-5 h-5 mr-2" />
            Accept
          </Button>
        </div>
      </div>
    </div>
  );
}
