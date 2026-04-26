'use client';

import { useState } from 'react';

type ShareProfileButtonProps = {
  profileUrl: string;
  displayName: string;
};

export default function ShareProfileButton({ profileUrl, displayName }: ShareProfileButtonProps) {
  const [status, setStatus] = useState('');

  const handleShare = async () => {
    const text = `Follow me on KLIQ365: ${profileUrl}`;
    try {
      if (typeof navigator !== 'undefined' && navigator.share) {
        await navigator.share({
          title: `${displayName} on KLIQ365`,
          text,
          url: profileUrl,
        });
        setStatus('Shared');
        return;
      }

      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(profileUrl);
        setStatus('Profile link copied');
        return;
      }

      setStatus('Copy this link manually');
    } catch {
      setStatus('Share canceled');
    }
  };

  return (
    <div>
      <button
        type="button"
        onClick={handleShare}
        className="rounded-xl border border-white/20 px-4 py-2 text-sm font-semibold text-white hover:bg-white/10"
        aria-label="Share profile"
      >
        Share Profile
      </button>
      {status ? <p className="mt-2 text-xs text-cyan-300">{status}</p> : null}
    </div>
  );
}
