/**
 * Kliq Radio — Pandora-style MVP: seed a station, continuous playback, thumbs feedback,
 * genome-based personalization (demo catalog).
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronLeft,
  Radio,
  ThumbsUp,
  ThumbsDown,
  SkipForward,
  Play,
  Pause,
  Sparkles,
  Heart,
} from 'lucide-react';
import { motion } from 'framer-motion';
import SEOEnhanced from '@/components/SEOEnhanced';
import { RADIO_GENOME_KEYS } from '@/lib/kliqRadio/catalog.js';
import {
  STATIC_RADIO_CATALOG,
  blendVectors,
  findSeedTrack,
  hashCode,
  loadDislikedIds,
  pickNextTrack,
  saveDislikedIds,
  vectorFromGenome,
} from '@/lib/kliqRadio/engine.js';

const HISTORY_CAP = 28;

function traitHue(key, value) {
  const base = Math.abs(hashCode(key)) % 360;
  const sat = 65 + value * 25;
  const light = 52 + (1 - value) * 8;
  return `hsl(${base}, ${sat}%, ${light}%)`;
}

function GenomeBars({ genome }) {
  return (
    <div className="grid gap-2 sm:grid-cols-5 mt-4">
      {RADIO_GENOME_KEYS.map((key) => {
        const v = genome[key] ?? 0;
        return (
          <div key={key} className="rounded-xl bg-white/5 border border-white/10 p-2.5">
            <div className="text-[10px] uppercase tracking-wide text-gray-500 mb-1 truncate">{key}</div>
            <div className="h-2 rounded-full bg-black/40 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{ width: `${Math.round(v * 100)}%`, background: traitHue(key, v) }}
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function KliqRadioPage() {
  const navigate = useNavigate();
  const audioRef = useRef(null);

  const [seedQuery, setSeedQuery] = useState('');
  const [stationOn, setStationOn] = useState(false);
  const [currentTrack, setCurrentTrack] = useState(null);
  const [preferenceVector, setPreferenceVector] = useState(() =>
    vectorFromGenome(STATIC_RADIO_CATALOG[0].genome),
  );
  const seedAnchorRef = useRef(vectorFromGenome(STATIC_RADIO_CATALOG[0].genome));
  const [historyIds, setHistoryIds] = useState([]);
  const [dislikedIds, setDislikedIds] = useState(() => loadDislikedIds());
  const [paused, setPaused] = useState(false);
  const [audioErr, setAudioErr] = useState(null);

  const catalog = STATIC_RADIO_CATALOG;

  const artStyle = useMemo(() => {
    if (!currentTrack) return {};
    const h = Math.abs(hashCode(currentTrack.id)) % 360;
    return {
      background: `linear-gradient(135deg, hsl(${h},70%,42%) 0%, hsl(${(h + 44) % 360},65%,38%) 45%, hsl(${(h + 120) % 360},55%,32%) 100%)`,
    };
  }, [currentTrack]);

  const playCurrent = useCallback(() => {
    const el = audioRef.current;
    if (!el || !currentTrack) return;
    el.src = currentTrack.audioUrl;
    el.load();
    const p = el.play();
    if (p && typeof p.catch === 'function') {
      p.catch((e) => {
        setAudioErr(e?.message || 'Playback blocked or failed');
      });
    }
  }, [currentTrack]);

  useEffect(() => {
    if (!stationOn || !currentTrack) return;
    setAudioErr(null);
    playCurrent();
  }, [stationOn, currentTrack, playCurrent]);

  const startStation = () => {
    const seed = findSeedTrack(seedQuery, catalog);
    const v = vectorFromGenome(seed.genome);
    seedAnchorRef.current = [...v];
    setPreferenceVector(v);
    setHistoryIds([]);
    setCurrentTrack(seed);
    setStationOn(true);
    setPaused(false);
  };

  const advanceStation = useCallback(
    (fromTrack, opts = {}) => {
      const dislikeOverride = opts.dislikeOverride;
      const prefOverride = opts.prefOverride;
      const played = [...historyIds];
      if (fromTrack) played.push(fromTrack.id);
      const trimmedHistory = played.slice(-HISTORY_CAP);
      const dislikes = dislikeOverride ?? dislikedIds;
      const pv = prefOverride ?? preferenceVector;

      const next = pickNextTrack({
        catalog,
        currentId: fromTrack?.id,
        preferenceVector: pv,
        dislikedIds: dislikes,
        historyIds: trimmedHistory,
        seedGenomeVector: seedAnchorRef.current,
      });

      setHistoryIds(trimmedHistory);
      if (prefOverride) setPreferenceVector(prefOverride);
      setCurrentTrack(next);
      setPaused(false);
    },
    [catalog, dislikedIds, historyIds, preferenceVector],
  );

  const onEnded = () => {
    if (!currentTrack) return;
    advanceStation(currentTrack);
  };

  const togglePause = () => {
    const el = audioRef.current;
    if (!el) return;
    if (paused) {
      el.play().catch(() => {});
      setPaused(false);
    } else {
      el.pause();
      setPaused(true);
    }
  };

  const thumbUp = () => {
    if (!currentTrack) return;
    const t = vectorFromGenome(currentTrack.genome);
    const nextPv = blendVectors(preferenceVector, t, 0.38);
    advanceStation(currentTrack, { prefOverride: nextPv });
  };

  const thumbDown = () => {
    if (!currentTrack) return;
    const id = currentTrack.id;
    const nextDislikes = [...dislikedIds, id];
    setDislikedIds(nextDislikes);
    saveDislikedIds(nextDislikes);
    advanceStation(currentTrack, { dislikeOverride: nextDislikes });
  };

  const skipNeutral = () => advanceStation(currentTrack);

  return (
    <div className="min-h-screen bg-[#0a0a0f] text-white font-['Outfit',sans-serif]">
      <SEOEnhanced
        title="Kliq Radio — personalized stations | KLIQ365"
        description="Start a station from a song, artist, genre, or mood. Kliq Radio keeps playing and learns from your thumbs — a simple genome-style taste model."
        keywords="kliq radio, personalized radio, music discovery, kliq365"
      />
      <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;500;600;700;800&display=swap" rel="stylesheet" />

      <audio ref={audioRef} className="hidden" playsInline onEnded={onEnded} />

      <header className="sticky top-0 z-50 border-b border-white/10 bg-[#0a0a0f]/95 backdrop-blur-xl">
        <div className="max-w-3xl mx-auto px-4 py-5">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 min-w-0">
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="p-2 rounded-xl hover:bg-white/5 transition-colors shrink-0 min-w-[44px] min-h-[44px] flex items-center justify-center touch-manipulation"
                aria-label="Back"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <div className="flex items-center gap-3 min-w-0">
                <div className="p-2.5 rounded-xl bg-gradient-to-br from-violet-500 to-fuchsia-600 shrink-0">
                  <Radio className="w-6 h-6 text-white" />
                </div>
                <div className="min-w-0">
                  <h1 className="text-xl font-bold truncate">Kliq Radio</h1>
                  <p className="text-sm text-gray-400 truncate">Personalized radio — MVP taste loop</p>
                </div>
              </div>
            </div>
            <Link
              to="/studio/music"
              className="text-xs font-semibold text-violet-300 hover:text-violet-200 shrink-0 hidden sm:inline"
            >
              Audio collections
            </Link>
          </div>
        </div>
      </header>

      <main className="max-w-3xl mx-auto px-4 py-8 pb-24">
        <motion.section
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className="rounded-3xl border border-white/10 bg-white/[0.04] p-6 sm:p-8 mb-8"
        >
          <div className="flex items-start gap-3 mb-4">
            <Sparkles className="w-5 h-5 text-fuchsia-400 shrink-0 mt-0.5" />
            <div>
              <h2 className="font-bold text-lg">How it works</h2>
              <p className="text-sm text-gray-400 mt-1 leading-relaxed">
                Type something you like — artist, vibe, or genre. We seed a station, keep the music flowing, and move your
                taste vector toward thumbs-up tracks (like a tiny Music Genome). Thumbs-down removes songs from your
                rotation on this device.
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <input
              type="text"
              value={seedQuery}
              onChange={(e) => setSeedQuery(e.target.value)}
              placeholder="e.g. chill ambient, jazz fusion, edm workout…"
              className="flex-1 rounded-2xl bg-black/30 border border-white/15 px-4 py-3 text-white placeholder:text-gray-500 focus:outline-none focus:ring-2 focus:ring-violet-500/60"
              aria-label="Seed your station"
            />
            <button
              type="button"
              onClick={startStation}
              className="inline-flex items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-500 to-fuchsia-600 px-6 py-3 font-semibold hover:opacity-95 min-h-[48px] touch-manipulation"
            >
              <Play className="w-5 h-5" />
              Start station
            </button>
          </div>
        </motion.section>

        {stationOn && currentTrack && (
          <motion.section
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="rounded-3xl overflow-hidden border border-white/10 shadow-xl shadow-violet-950/40"
          >
            <div className="aspect-[16/10] sm:aspect-[2/1] relative flex items-end p-6 sm:p-10" style={artStyle}>
              <div className="relative z-10">
                <p className="text-xs font-semibold uppercase tracking-widest text-white/70 mb-1">Now playing</p>
                <h3 className="text-2xl sm:text-4xl font-extrabold drop-shadow-lg">{currentTrack.title}</h3>
                <p className="text-white/85 text-lg mt-1">{currentTrack.artist}</p>
                <div className="flex flex-wrap gap-2 mt-4">
                  {currentTrack.genres.map((g) => (
                    <span key={g} className="text-xs font-medium px-3 py-1 rounded-full bg-black/35 border border-white/15">
                      {g}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            <div className="bg-[#111118] p-6 sm:p-8 border-t border-white/10">
              <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
                <button
                  type="button"
                  onClick={thumbDown}
                  className="h-14 w-14 rounded-2xl border border-white/15 bg-white/5 hover:bg-red-500/20 hover:border-red-500/40 flex items-center justify-center transition-colors touch-manipulation"
                  aria-label="Thumbs down"
                >
                  <ThumbsDown className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onClick={togglePause}
                  className="h-16 w-16 rounded-2xl bg-white text-black flex items-center justify-center hover:bg-gray-100 transition-colors touch-manipulation"
                  aria-label={paused ? 'Play' : 'Pause'}
                >
                  {paused ? <Play className="w-8 h-8 ml-1" /> : <Pause className="w-8 h-8" />}
                </button>
                <button
                  type="button"
                  onClick={thumbUp}
                  className="h-14 w-14 rounded-2xl border border-white/15 bg-white/5 hover:bg-emerald-500/20 hover:border-emerald-500/40 flex items-center justify-center transition-colors touch-manipulation"
                  aria-label="Thumbs up"
                >
                  <ThumbsUp className="w-6 h-6" />
                </button>
                <button
                  type="button"
                  onClick={skipNeutral}
                  className="h-14 px-5 rounded-2xl border border-white/15 bg-white/5 hover:bg-white/10 flex items-center gap-2 font-medium touch-manipulation"
                  aria-label="Skip track"
                >
                  <SkipForward className="w-5 h-5" />
                  Skip
                </button>
              </div>

              <p className="text-center text-xs text-gray-500 mt-4 flex items-center justify-center gap-1">
                <Heart className="w-3.5 h-3.5 text-fuchsia-400" />
                Thumbs up blends your taste toward this track · thumbs down bans it here
              </p>

              {audioErr && (
                <p className="text-center text-sm text-amber-400 mt-3" role="alert">
                  {audioErr}
                </p>
              )}

              <div className="mt-8">
                <h4 className="text-sm font-bold text-gray-300 flex items-center gap-2 mb-1">
                  <Sparkles className="w-4 h-4 text-violet-400" />
                  Track genome (MVP facets)
                </h4>
                <p className="text-xs text-gray-500 mb-2">Used with cosine similarity for what plays next.</p>
                <GenomeBars genome={currentTrack.genome} />
              </div>
            </div>
          </motion.section>
        )}

        {!stationOn && (
          <p className="text-center text-sm text-gray-600 mt-8">
            Demo catalog: royalty-free SoundHelix streams. Swap the catalog for licensed feeds when you scale.
          </p>
        )}
      </main>
    </div>
  );
}
