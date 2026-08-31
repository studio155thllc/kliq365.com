import React, { useEffect, useRef, useState } from 'react';
import { getMascotPosterUrl, MASCOT_VIDEO_WITH_AUDIO } from '@/constants/mascotMedia';

// Hard ceiling so a slow/failed video load can never trap someone on this screen —
// same asset is ~5s; this fires slightly after in case 'ended' doesn't reliably reach us
// on some mobile browsers.
const MAX_DISPLAY_MS = 5600;

/**
 * Full-screen one-shot welcome moment shown right after a successful login, before
 * navigating into the app. Plays once (not looped) and always hands off to `onDone`.
 *
 * Sound: uses dragon-hero-audio.mp4 (has a real audio track). Tries unmuted autoplay
 * first (login is a user gesture). If the browser blocks it, falls back to muted
 * autoplay + a tap-to-unmute control.
 */
export default function LoginWelcomeSplash({ name, onDone }) {
  const videoRef = useRef(null);
  const firedRef = useRef(false);
  const [needsUnmuteTap, setNeedsUnmuteTap] = useState(false);
  const posterSrc = getMascotPosterUrl();

  const finish = () => {
    if (firedRef.current) return;
    firedRef.current = true;
    onDone?.();
  };

  useEffect(() => {
    const t = setTimeout(finish, MAX_DISPLAY_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;

    video.muted = false;
    const playPromise = video.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        video.muted = true;
        setNeedsUnmuteTap(true);
        video.play().catch(() => {
          finish();
        });
      });
    }
    return undefined;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUnmuteTap = (e) => {
    e.stopPropagation();
    const video = videoRef.current;
    if (!video) return;
    video.muted = false;
    video.play().catch(() => {});
    setNeedsUnmuteTap(false);
  };

  return (
    <div
      role="status"
      aria-live="polite"
      onClick={finish}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'radial-gradient(ellipse at 50% 32%, #16132e 0%, #0b0a17 62%, #060510 100%)',
        cursor: 'pointer',
      }}
    >
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          finish();
        }}
        style={{
          position: 'absolute',
          top: 'max(1rem, env(safe-area-inset-top))',
          right: '1rem',
          padding: '0.5rem 1rem',
          borderRadius: '9999px',
          border: '1px solid rgba(255,255,255,0.2)',
          background: 'rgba(11,10,23,0.8)',
          color: '#fff',
          fontSize: '0.875rem',
          fontWeight: 600,
          cursor: 'pointer',
        }}
      >
        Skip → Enter
      </button>
      <div style={{ position: 'relative' }}>
        <video
          ref={videoRef}
          src={MASCOT_VIDEO_WITH_AUDIO}
          poster={posterSrc}
          playsInline
          onEnded={finish}
          onError={finish}
          aria-label={
            name
              ? `Welcome back, ${name} — animation with sound`
              : 'Welcome back animation with sound'
          }
          style={{
            width: 'min(72vmin, 360px)',
            height: 'auto',
            aspectRatio: '1 / 1',
            objectFit: 'contain',
            filter: 'drop-shadow(0 20px 40px rgba(110,231,183,0.3))',
            display: 'block',
            borderRadius: '50%',
            overflow: 'hidden',
            background: 'radial-gradient(circle at 50% 45%, #1a1730 0%, #0b0a17 70%)',
            border: '2px solid rgba(110,231,183,0.35)',
            boxShadow: '0 8px 24px rgba(79,124,255,0.3)',
          }}
        />
        {needsUnmuteTap && (
          <button
            type="button"
            onClick={handleUnmuteTap}
            aria-label="Tap to unmute"
            style={{
              position: 'absolute',
              bottom: '8px',
              right: '8px',
              width: '36px',
              height: '36px',
              borderRadius: '50%',
              border: '1px solid rgba(255,255,255,0.25)',
              background: 'rgba(11,10,23,0.75)',
              backdropFilter: 'blur(4px)',
              color: '#fff',
              fontSize: '16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              animation: 'unmute-pulse 1.6s ease-in-out infinite',
            }}
          >
            🔇
          </button>
        )}
      </div>
      <p
        aria-hidden="true"
        style={{
          marginTop: '0.75rem',
          fontSize: 'clamp(1.35rem, 4vw, 1.75rem)',
          fontWeight: 800,
          letterSpacing: '0.02em',
        }}
      >
        <span style={{ color: '#4f7cff' }}>KL</span>
        <span style={{ color: '#8b5cf6' }}>IQ</span>
        <span
          style={{
            background: 'linear-gradient(135deg, #67e8f9, #6ee7b7)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
          }}
        >
          365
        </span>
      </p>
      <p
        style={{
          marginTop: '0.5rem',
          color: 'rgba(199, 193, 255, 0.85)',
          fontSize: '1.05rem',
          fontWeight: 500,
        }}
      >
        {name ? `Welcome back, ${name}!` : 'Welcome back!'}
      </p>
      <p
        style={{
          marginTop: '0.5rem',
          color: 'rgba(199, 193, 255, 0.4)',
          fontSize: '0.75rem',
          letterSpacing: '0.04em',
          textTransform: 'uppercase',
        }}
      >
        {needsUnmuteTap ? 'Tap speaker for sound · tap anywhere to continue' : 'Tap to continue'}
      </p>
      <style>{`
        @keyframes unmute-pulse {
          0%, 100% { transform: scale(1); opacity: 0.9; }
          50% { transform: scale(1.08); opacity: 1; }
        }
      `}</style>
    </div>
  );
}
