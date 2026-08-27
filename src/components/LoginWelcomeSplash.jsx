import React, { useEffect, useRef, useState } from 'react';
import {
  getMascotVideoUrl,
  getMascotPosterUrl,
  resolveMascotAudioUrl,
} from '@/constants/mascotMedia';

// Hard ceiling so a slow/failed video load can never trap someone on this screen —
// same asset is 5s; this fires slightly after in case 'ended' doesn't reliably reach us
// on some mobile browsers.
const MAX_DISPLAY_MS = 5600;

/**
 * Full-screen one-shot welcome moment shown right after a successful login, before
 * navigating into the app. Plays once (not looped — this is a "welcome back" beat tied
 * to a specific action, not ambient decoration) and always hands off to `onDone`,
 * whether the video finishes normally, errors, or a user taps to skip.
 *
 * Audio: plays companion file from `npm run import:mascot-audio` when present;
 * also tries unmuted video if the MP4 itself has a soundtrack.
 */
export default function LoginWelcomeSplash({ name, onDone }) {
  const videoRef = useRef(null);
  const audioRef = useRef(null);
  const firedRef = useRef(false);
  const [audioUrl, setAudioUrl] = useState(null);
  const [videoSrc] = useState(() => getMascotVideoUrl());
  const posterSrc = getMascotPosterUrl();

  const finish = () => {
    if (firedRef.current) return;
    firedRef.current = true;
    try {
      audioRef.current?.pause();
    } catch {
      /* ignore */
    }
    onDone?.();
  };

  useEffect(() => {
    const t = setTimeout(finish, MAX_DISPLAY_MS);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    let cancelled = false;
    resolveMascotAudioUrl().then((url) => {
      if (!cancelled) setAudioUrl(url);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  // Login submit is a user gesture; play companion audio, or unmuted video if no companion.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return undefined;

    const tryPlayVideo = (withSound) => {
      video.defaultMuted = !withSound;
      video.muted = !withSound;
      const p = video.play();
      if (p && typeof p.then === 'function') {
        p.catch(() => {
          video.muted = true;
          video.play().catch(() => {});
        });
      }
    };

    // Prefer companion audio track so we don't double-play when video also has sound.
    if (audioUrl) {
      tryPlayVideo(false);
      return undefined;
    }

    tryPlayVideo(true);
    return undefined;
  }, [audioUrl]);

  useEffect(() => {
    if (!audioUrl) return undefined;
    const audio = audioRef.current;
    if (!audio) return undefined;
    audio.volume = 1;
    const p = audio.play();
    if (p && typeof p.then === 'function') {
      p.catch(() => {});
    }
    return () => {
      try {
        audio.pause();
      } catch {
        /* ignore */
      }
    };
  }, [audioUrl]);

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
      {audioUrl ? (
        <audio ref={audioRef} src={audioUrl} preload="auto" aria-hidden="true" />
      ) : null}
      <video
        ref={videoRef}
        src={videoSrc}
        poster={posterSrc}
        autoPlay
        playsInline
        onEnded={finish}
        onError={finish}
        aria-label="KLIQ three sixty five — welcome animation"
        style={{
          width: 'min(72vmin, 360px)',
          height: 'auto',
          aspectRatio: '1 / 1',
          objectFit: 'contain',
          filter: 'drop-shadow(0 20px 40px rgba(110,231,183,0.3))',
          borderRadius: '50%',
          overflow: 'hidden',
          background: 'radial-gradient(circle at 50% 45%, #1a1730 0%, #0b0a17 70%)',
          border: '2px solid rgba(110,231,183,0.35)',
          boxShadow: '0 8px 24px rgba(79,124,255,0.3)',
        }}
      />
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
        Tap to continue
      </p>
    </div>
  );
}
