import { useState } from 'react';
import { UserPlus, Check, Share2 } from 'lucide-react';

/**
 * Copy a personal invite link so friends can join and find you.
 * Link: /register?invite=username (and optional next=/user/username after signup).
 */
export default function InviteFriendsButton({
  username,
  className = '',
  label = 'Invite friends',
  dark = true,
}) {
  const [copied, setCopied] = useState(false);
  const un = String(username || '').trim().replace(/^@/, '');

  const buildUrl = () => {
    const origin = typeof window !== 'undefined' ? window.location.origin : 'https://kliq365.com';
    if (!un) return `${origin}/register`;
    return `${origin}/register?invite=${encodeURIComponent(un)}&next=${encodeURIComponent(`/user/${un}`)}`;
  };

  const handleInvite = async () => {
    const url = buildUrl();
    const shareText = un
      ? `Join me on KLIQ365 — @${un}\n${url}`
      : `Join me on KLIQ365\n${url}`;
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({ title: 'Join me on KLIQ365', text: shareText, url });
        return;
      }
    } catch {
      /* fall through to clipboard */
    }
    try {
      await navigator.clipboard.writeText(shareText);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* ignore */
    }
  };

  return (
    <button
      type="button"
      onClick={handleInvite}
      className={`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition ${className}`}
      style={
        dark
          ? { background: 'linear-gradient(135deg, #6366f1, #8b5cf6)', color: '#fff' }
          : undefined
      }
    >
      {copied ? <Check className="w-4 h-4" /> : typeof navigator !== 'undefined' && navigator.share ? <Share2 className="w-4 h-4" /> : <UserPlus className="w-4 h-4" />}
      {copied ? 'Link copied' : label}
    </button>
  );
}
