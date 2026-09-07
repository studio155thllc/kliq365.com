import React, { useEffect, useRef, useState } from 'react';
import {
  getMascotVideoUrl,
  getMascotPosterUrl,
  resolveMascotAudioUrl,
} from '@/constants/mascotMedia';

/**
 * Showcase hero mascot: video autoplays muted (browser policy).
 * Tap/click plays companion audio (from import:mascot-audio or Studio file picker) once.
 */
export default function ShowcaseMascotHero() {
  const videoRef = useRef(null);
  const audioRef = useRef(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [soundOn, setSoundOn] = useState(false);
  const [videoSrc] = useState(() => getMascotVideoUrl());
  const posterSrc = getMascotPosterUrl();

  useEffect(() => {
    let cancelled = false;
    resolveMascotAudioUrl().then((url) => {
      if (!cancelled) setAudioUrl(url);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const playSound = async () => {
    if (!audioUrl) return;
    const audio = audioRef.current;
    if (!audio) return;
    try {
      audio.currentTime = 0;
      await audio.play();
      setSoundOn(true);
    } catch {
      setSoundOn(false);
    }
  };

  return (
    <button
      type="button"
      onClick={playSound}
      aria-label={
        audioUrl
          ? soundOn
            ? 'KLIQ365 mascot playing'
            : 'Tap mascot for sound'
          : 'KLIQ365 — dragon mascot as the letter I in KLIQ, with 365'
      }
      className="showcase-hero-mascot"
      style={{
        display: 'block',
        padding: 0,
        margin: '0 auto 1.5rem',
        border: 'none',
        background: 'transparent',
        cursor: audioUrl ? 'pointer' : 'default',
        width: 'min(72vw, 360px)',
      }}
    >
      {audioUrl ? (
        <audio ref={audioRef} src={audioUrl} preload="auto" onEnded={() => setSoundOn(false)} />
      ) : null}
      <video
        ref={videoRef}
        src={videoSrc}
        poster={posterSrc}
        width={360}
        height={360}
        autoPlay
        muted
        playsInline
        preload="auto"
        style={{
          width: '100%',
          height: 'auto',
          aspectRatio: '1 / 1',
          filter: 'drop-shadow(0 20px 40px rgba(110,231,183,0.3))',
          objectFit: 'contain',
          borderRadius: '50%',
          overflow: 'hidden',
          background: 'radial-gradient(circle at 50% 45%, #1a1730 0%, #0b0a17 70%)',
          border: '2px solid rgba(110,231,183,0.35)',
          boxShadow: '0 8px 24px rgba(79,124,255,0.3)',
          pointerEvents: 'none',
        }}
      />
      {audioUrl ? (
        <span
          style={{
            display: 'block',
            marginTop: '0.5rem',
            fontSize: '0.75rem',
            letterSpacing: '0.04em',
            textTransform: 'uppercase',
            color: 'rgba(103, 232, 249, 0.75)',
          }}
        >
          {soundOn ? 'Playing…' : 'Tap for sound'}
        </span>
      ) : null}
    </button>
  );
}
