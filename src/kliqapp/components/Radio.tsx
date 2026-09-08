import { useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Pause, Play, Plus, Check, Radio as RadioIcon, Users } from "lucide-react";
import { toast } from "sonner";
import type { KliqStation } from "../types";
import { kliqApi } from "../api";

const GENRES = ["All", "Top 40", "Lo-Fi", "Indie", "Talk"];

const compact = (n: number) =>
  n >= 1000 ? `${(n / 1000).toFixed(n >= 10000 ? 0 : 1)}k` : `${n}`;

export function Radio() {
  const queryClient = useQueryClient();
  const [genre, setGenre] = useState("All");
  const [current, setCurrent] = useState<KliqStation | null>(null);
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const listKey = ["kliq365", "radio", genre];
  const { data: stations, isPending } = useQuery({
    queryKey: listKey,
    queryFn: () => kliqApi.getStations(genre),
  });

  // Listener heartbeat while a live station is playing.
  useEffect(() => {
    if (!current || !playing) return;
    void kliqApi.heartbeatListener(current.slug);
    const t = setInterval(() => void kliqApi.heartbeatListener(current.slug), 30_000);
    return () => clearInterval(t);
  }, [current, playing]);

  useEffect(() => () => audioRef.current?.pause(), []);

  const toggle = async (station: KliqStation) => {
    if (!station.streamUrl) {
      toast.info(`${station.name} is off air — check back when it goes live.`);
      return;
    }
    if (current?.id === station.id) {
      if (playing) {
        audioRef.current?.pause();
        setPlaying(false);
      } else {
        try {
          await audioRef.current?.play();
          setPlaying(true);
        } catch {
          toast.error("Couldn't start the stream.");
        }
      }
      return;
    }
    audioRef.current?.pause();
    const audio = new Audio(station.streamUrl);
    audio.crossOrigin = "anonymous";
    audioRef.current = audio;
    setCurrent(station);
    try {
      await audio.play();
      setPlaying(true);
    } catch {
      toast.error("This stream isn't reachable right now.");
      setPlaying(false);
    }
  };

  const follow = async (station: KliqStation) => {
    try {
      const updated = await kliqApi.toggleStationFollow(station.slug);
      queryClient.setQueryData<KliqStation[]>(listKey, (prev) =>
        (prev ?? []).map((s) => (s.id === updated.id ? updated : s)),
      );
      if (current?.id === updated.id) setCurrent(updated);
    } catch {
      toast.error("Couldn't update — try again.");
    }
  };

  return (
    <div className="mx-auto w-full max-w-3xl space-y-5 pb-24">
      <div>
        <h1 className="font-display text-xl font-bold text-foreground">Radio</h1>
        <p className="text-sm text-muted-foreground">
          Stations run by creators — live, curated, and always on.
        </p>
      </div>

      <div className="flex flex-wrap gap-2">
        {GENRES.map((g) => (
          <button
            key={g}
            type="button"
            onClick={() => setGenre(g)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
              g === genre
                ? "bg-primary text-primary-foreground"
                : "border border-border text-muted-foreground hover:text-foreground"
            }`}
          >
            {g}
          </button>
        ))}
      </div>

      {isPending && (
        <div className="grid gap-4 sm:grid-cols-2">
          {[0, 1].map((i) => (
            <div key={i} className="h-72 animate-pulse rounded-2xl bg-card" />
          ))}
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        {stations?.map((s) => {
          const isCurrent = current?.id === s.id;
          return (
            <article
              key={s.id}
              className="group relative overflow-hidden rounded-2xl border border-border bg-card"
            >
              <div className="relative h-44">
                <img
                  src={s.coverUrl}
                  alt={`${s.name} station cover`}
                  className="h-full w-full object-cover"
                />
                <div className="media-scrim absolute inset-0" />
                {s.isLive && (
                  <span className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-background/70 px-2.5 py-1 text-xs font-semibold text-on-media backdrop-blur">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-primary" />
                    LIVE · {compact(s.listeners)}
                  </span>
                )}
                <button
                  type="button"
                  aria-label={isCurrent && playing ? `Pause ${s.name}` : `Play ${s.name}`}
                  onClick={() => toggle(s)}
                  className="brand-gradient absolute bottom-3 right-3 flex h-12 w-12 items-center justify-center rounded-full text-primary-foreground shadow-lg transition-transform hover:scale-105"
                >
                  {isCurrent && playing ? (
                    <Pause className="h-5 w-5 fill-current" />
                  ) : (
                    <Play className="ml-0.5 h-5 w-5 fill-current" />
                  )}
                </button>
              </div>

              <div className="space-y-2 p-4">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <h2 className="truncate text-sm font-semibold text-foreground">{s.name}</h2>
                    <p className="text-xs text-muted-foreground">
                      {s.genre}
                      {s.host ? ` · hosted by ${s.host.displayName}` : ""}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => follow(s)}
                    className={`flex shrink-0 items-center gap-1 rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                      s.following
                        ? "bg-primary/15 text-primary"
                        : "border border-border text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {s.following ? <Check className="h-3.5 w-3.5" /> : <Plus className="h-3.5 w-3.5" />}
                    {s.following ? "Following" : "Follow"}
                  </button>
                </div>
                <p className="line-clamp-2 text-sm text-muted-foreground">{s.description}</p>
              </div>
            </article>
          );
        })}
      </div>

      {/* Now-playing bar */}
      {current && (
        <div className="fixed inset-x-0 bottom-14 z-30 px-4 md:bottom-4">
          <div className="mx-auto flex max-w-3xl items-center gap-3 rounded-2xl border border-border bg-card/95 p-3 shadow-xl backdrop-blur">
            <img
              src={current.coverUrl}
              alt=""
              className={`h-11 w-11 rounded-xl object-cover ${playing ? "animate-pulse" : ""}`}
            />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-foreground">{current.name}</p>
              <p className="flex items-center gap-1 truncate text-xs text-muted-foreground">
                <RadioIcon className="h-3 w-3" />
                {playing ? "Playing live" : "Paused"} ·
                <Users className="h-3 w-3" /> {compact(current.listeners)} listening
              </p>
            </div>
            <button
              type="button"
              aria-label={playing ? "Pause" : "Play"}
              onClick={() => toggle(current)}
              className="brand-gradient flex h-10 w-10 items-center justify-center rounded-full text-primary-foreground"
            >
              {playing ? (
                <Pause className="h-4 w-4 fill-current" />
              ) : (
                <Play className="ml-0.5 h-4 w-4 fill-current" />
              )}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
