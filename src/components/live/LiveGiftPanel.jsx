import { useEffect, useState } from 'react';
import { Gift, Coins } from 'lucide-react';
import {
  fetchGiftCatalog,
  fetchGiftWallet,
  claimDailyCheers,
  sendLiveGift,
  fetchChannelGifts,
} from '@/api/creatorApi';

/**
 * Live gift panel — catalog, wallet, daily cheers, send to host.
 */
export default function LiveGiftPanel({
  toUsername,
  channel,
  onSent,
  className = '',
}) {
  const [gifts, setGifts] = useState([]);
  const [balance, setBalance] = useState(0);
  const [recent, setRecent] = useState([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [flying, setFlying] = useState(null);

  const refresh = async () => {
    try {
      const [cat, wallet, ch] = await Promise.all([
        fetchGiftCatalog(),
        fetchGiftWallet(),
        channel ? fetchChannelGifts(channel) : Promise.resolve({ gifts: [] }),
      ]);
      setGifts(Array.isArray(cat?.gifts) ? cat.gifts : []);
      setBalance(Number(wallet?.balance) || 0);
      setRecent(Array.isArray(ch?.gifts) ? ch.gifts : []);
    } catch (e) {
      setError(e.message || 'Could not load gifts');
    }
  };

  useEffect(() => {
    refresh();
    const id = setInterval(refresh, 12000);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [channel, toUsername]);

  const handleClaim = async () => {
    setBusy(true);
    setError('');
    try {
      const out = await claimDailyCheers();
      setBalance(out.balance);
      if (!out.claimed) setError(out.message || 'Already claimed');
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const handleSend = async (giftId) => {
    if (!toUsername || busy) return;
    setBusy(true);
    setError('');
    try {
      const out = await sendLiveGift({ toUsername, giftId, channel });
      setFlying(out.gift?.emoji || '🎁');
      setTimeout(() => setFlying(null), 1800);
      onSent?.(out.gift);
      await refresh();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  if (!toUsername) return null;

  return (
    <div className={`rounded-2xl border border-white/10 bg-black/50 backdrop-blur p-3 ${className}`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Gift className="w-4 h-4 text-pink-400" />
          Live gifts
        </div>
        <div className="flex items-center gap-2 text-xs text-amber-300">
          <Coins className="w-3.5 h-3.5" />
          {balance} coins
        </div>
      </div>
      <button
        type="button"
        disabled={busy}
        onClick={handleClaim}
        className="mb-2 w-full text-xs py-1.5 rounded-lg bg-white/10 text-white hover:bg-white/15 disabled:opacity-50"
      >
        Claim daily cheers
      </button>
      <div className="grid grid-cols-3 gap-2">
        {gifts.map((g) => (
          <button
            key={g.id}
            type="button"
            disabled={busy || balance < g.coins}
            onClick={() => handleSend(g.id)}
            className="rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 p-2 text-center disabled:opacity-40"
          >
            <div className="text-2xl">{g.emoji}</div>
            <div className="text-[10px] text-white/80 mt-1">{g.name}</div>
            <div className="text-[10px] text-amber-300">{g.coins}c</div>
          </button>
        ))}
      </div>
      {error && <p className="text-[11px] text-red-400 mt-2">{error}</p>}
      {recent.length > 0 && (
        <div className="mt-2 max-h-20 overflow-y-auto text-[11px] text-white/70 space-y-0.5">
          {recent.slice(0, 8).map((g) => (
            <div key={g.id}>
              {g.emoji} @{g.fromUsername} → @{g.toUsername}
            </div>
          ))}
        </div>
      )}
      {flying && (
        <div className="pointer-events-none fixed inset-0 flex items-center justify-center z-[80]">
          <span className="text-7xl animate-bounce drop-shadow-2xl">{flying}</span>
        </div>
      )}
    </div>
  );
}
